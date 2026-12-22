// ΣΥΝ-01 φάση 2 (#56): λίστα θεμάτων BCF πάνω στην ΑΛΗΘΙΝΗ σελίδα (Chromium, ψεύτικα δεδομένα). Η σελίδα ελέγχων δεν τη
// δείχνει ακόμη (φάση 3)· εδώ τη στήνει το τεστ σε ένα δοχείο, με τον viewer της σελίδας.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.stoixeia('1')?.length > 1`;
const G1 = '0123456789abcdefABCDEF', G2 = '1123456789abcdefABCD_$', G3 = '2123456789abcdefABCDEF';

const thema = (guid, eidos, titlos, kodikos, stoixeia) => ({
  v: 1, guid, ...{ ΣΥΓΚΡΟΥΣΗ: { sovarotita: 'Κρίσιμο', typos: 'Σύγκρουση' }, ΠΡΟΣΟΧΗ: { sovarotita: 'Σημαντικό', typos: 'Έλεγχος' }, ΘΕΜΑ: { sovarotita: 'Μικρό', typos: 'Θέμα μοντέλου' } }[eidos],
  katastasi: 'Ανοιχτό', titlos, kanonas: { kodikos, arthro: 'ΝΟΚ άρθ. 11', syndesmoi: [] }, ypefthynos: 'Α', syggrafeas: 'Έλεγχος ΣΥΝ-01',
  dimiourgia: '2026-12-20T10:00:00+02:00', perigrafi: null, stoixeia,
});
const THEMATA = [
  thema('00000000-0000-4000-8000-000000000003', 'ΘΕΜΑ', 'Όνομα επιπέδου εκτός προτύπου', 'ΟΝΟΜ-01', []),
  thema('00000000-0000-4000-8000-000000000001', 'ΣΥΓΚΡΟΥΣΗ', 'Κολώνα σε δοκάρι', 'ΣΥΓΚ-01', [G1, G2]),
  thema('00000000-0000-4000-8000-000000000002', 'ΠΡΟΣΟΧΗ', 'Ύψος στηθαίου', 'ΣΤΗΘ-01', [G3]),
  { ...thema('00000000-0000-4000-8000-000000000004', 'ΣΥΓΚΡΟΥΣΗ', 'Χωρίς κανόνα', 'Χ', []), kanonas: null },   // άκυρο: δεν φαίνεται
];
const CSS = `#dok .v3-themata{position:fixed;right:8px;top:8px;width:460px;background:#fff;font:13px system-ui;padding:8px;border:1px solid #ccc;z-index:9}
#dok .v3-themata-chip{margin-right:4px}#dok .v3-themata-chip[aria-pressed=true]{background:#333;color:#fff}#dok .v3-themata-lista{list-style:none;padding:0}
#dok .v3-themata-gr{display:flex;gap:6px;align-items:center;padding:3px 0}#dok .v3-themata-sov{width:72px;font-weight:600}
#dok [data-sovarotita=Κρίσιμο] .v3-themata-sov{color:#b00}#dok [data-sovarotita=Σημαντικό] .v3-themata-sov{color:#b60}#dok .v3-themata-anoixe{flex:1;text-align:left}`;

test('θέματα: φίλτρο σοβαρότητας με μετρητές, κατάσταση / υπεύθυνος, άνοιγμα = όψη + επιλογή IfcGuid', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const grammes = () => s.trexe(`return [...document.querySelectorAll('#dok .v3-themata-gr')].map(g => [g.dataset.sovarotita, g.querySelector('#dok .v3-themata-anoixe').textContent, g.dataset.katastasi]);`);
  const chips = () => s.trexe(`return [...document.querySelectorAll('#dok .v3-themata-chip')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : ''));`);
  const minima = () => s.trexe(`return document.querySelector('#dok .v3-themata-minima').textContent;`);
  try {
    await s.perimene(FORTOSE);
    // IfcGuid στα ψεύτικα στοιχεία (τα ψεύτικα gid δεν έχουν 22 χαρακτήρες)
    await s.trexe(`const f = __v3.stoixeia('1'); f[0].gid = '${G1}'; f[1].gid = '${G2}';
      const st = document.createElement('style'); st.textContent = ${JSON.stringify(CSS)}; document.head.append(st);
      document.getElementById('dok')?.removeAttribute('id'); const d = document.createElement('div'); d.id = 'dok'; d.style.cssText = 'position:fixed;inset:90px 20px 20px auto;width:640px;overflow:auto;z-index:2147483000;background:#fff'; document.body.append(d);
      const m = await import('/v3/lista_thematon.js');
      window.__allages = []; window.__opseis = [];
      __v3.on('opsi', o => __opseis.push(o.onoma));
      const opsi = __v3.opsi.pare('Όψη θέματος 1');
      window.__ui = m.listaThematonUI(d, __v3, { allagi: t => __allages.push(t), opsiGia: g => (g.endsWith('1') ? opsi : null) });
      __ui.ananeosi(${JSON.stringify(THEMATA)});`);

    assert.deepEqual(await chips(), ['Κρίσιμο (1)', 'Σημαντικό (1)', 'Μικρό (1)']);
    assert.deepEqual(await grammes(), [['Κρίσιμο', 'Κολώνα σε δοκάρι', 'Ανοιχτό'], ['Σημαντικό', 'Ύψος στηθαίου', 'Ανοιχτό'], ['Μικρό', 'Όνομα επιπέδου εκτός προτύπου', 'Ανοιχτό']],
      'πρώτα το πιο σοβαρό· το θέμα χωρίς κανόνα δεν φαίνεται');

    // φίλτρο: πατημένα Κρίσιμο + Μικρό → δύο γραμμές· οι μετρητές μετρούν όλα
    await s.klik('#dok .v3-themata-chip[data-sovarotita="Κρίσιμο"]');
    await s.klik('#dok .v3-themata-chip[data-sovarotita="Μικρό"]');
    assert.deepEqual(await chips(), ['Κρίσιμο (1)*', 'Σημαντικό (1)', 'Μικρό (1)*']);
    assert.deepEqual((await grammes()).map(g => g[0]), ['Κρίσιμο', 'Μικρό']);
    await s.klik('#dok .v3-themata-chip[data-sovarotita="Κρίσιμο"]');
    await s.klik('#dok .v3-themata-chip[data-sovarotita="Μικρό"]');
    assert.equal((await grammes()).length, 3, 'κανένα πατημένο = όλα');

    // ΘΕΜ-BCF: τα «Κλειστό» κρύβονται από προεπιλογή· εδώ «Εμφάνιση κλειστών», ώστε το θέμα να μένει στη λίστα μετά το κλείσιμο
    assert.equal(await s.trexe(`return document.querySelector('#dok .v3-themata-kleista input').checked;`), false);
    await s.trexe(`document.querySelector('#dok .v3-themata-kleista input').click();`);
    // κατάσταση και υπεύθυνος: η σελίδα παίρνει το έγκυρο θέμα, η σειρά ξαναβγαίνει, η εστίαση μένει στο ίδιο πεδίο
    await s.trexe(`const g = document.querySelector('#dok [data-guid$="1"] .v3-themata-katastasi'); g.focus(); g.value = 'Κλειστό'; g.dispatchEvent(new Event('change'));`);
    assert.deepEqual(await s.trexe('return __allages.map(t => [t.guid.slice(-1), t.katastasi, t.ypefthynos]);'), [['1', 'Κλειστό', 'Α']]);
    assert.equal(await s.trexe(`return document.activeElement.matches('#dok [data-guid$="1"] .v3-themata-katastasi');`), true);
    await s.trexe(`const g = document.querySelector('#dok [data-guid$="2"] .v3-themata-ypefthynos'); g.value = 'Η/Μ'; g.dispatchEvent(new Event('change'));`);
    assert.deepEqual(await s.trexe('return __allages.at(-1) && [__allages.at(-1).ypefthynos, __allages.at(-1).sovarotita, __allages.at(-1).kanonas.kodikos];'), ['Η/Μ', 'Σημαντικό', 'ΣΤΗΘ-01']);
    assert.deepEqual(await s.trexe('return __ui.themata().map(t => t.katastasi + "/" + t.ypefthynos);'), ['Ανοιχτό/Α', 'Κλειστό/Α', 'Ανοιχτό/Η/Μ']);

    // άνοιγμα: όψη + επιλογή των δύο IfcGuid · θέμα με IfcGuid που δεν υπάρχει → μήνυμα
    await s.klik('#dok [data-guid$="1"] .v3-themata-anoixe');
    await s.perimene(`__v3.epilogi.epilegmena().length === 2`);
    assert.deepEqual(await s.trexe(`return __v3.epilogi.epilegmena().map(k => __v3.stoixeia(k.orofos)[k.id].gid).sort();`), [G1, G2].sort());
    assert.deepEqual(await s.trexe('return __opseis;'), ['Όψη θέματος 1']);
    assert.equal(await minima(), '');
    if (process.env.EIKONA_THEMATA) writeFileSync(process.env.EIKONA_THEMATA, await s.eikona());
    await s.klik('#dok [data-guid$="2"] .v3-themata-anoixe');
    await s.perimene(`document.querySelector('#dok .v3-themata-minima').textContent !== ''`);
    assert.equal(await minima(), 'Δεν βρέθηκε 1 στοιχείο του θέματος στους φορτωμένους ορόφους.');
    assert.equal(await s.trexe('return __v3.epilogi.epilegmena().length;'), 0, 'καμία επιλογή από το προηγούμενο θέμα');

    await s.trexe('__ui.katastrofi();');
    assert.equal(await s.trexe(`return document.querySelector('#dok .v3-themata');`), null);
  } finally { await s.kleise(); }
});
