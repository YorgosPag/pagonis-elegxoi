// ΘΕΜ-BCF-ΕΙΣ-02 στην αληθινή σελίδα, σε Chromium: το κουμπί «Εισαγωγή .bcfzip» του πάνελ «Θέματα» διαβάζει αρχείο BCF
// (v3/bcf_eisagogi.js) και γράφει τα θέματα στην ΙΔΙΑ αποθήκη με το «+ Νέο θέμα». Θέμα με guid που υπάρχει ήδη = παράλειψη,
// θέμα χωρίς όψη = δεν μπαίνει (η βάση γράφει μόνο θέματα 3D), άκυρο αρχείο = μήνυμα, όχι σφάλμα στην κονσόλα.
// Τα αρχεία .bcfzip τα φτιάχνει ο ΙΔΙΟΣ εξαγωγέας της σελίδας (v3/bcfzip.js): εξαγωγή → εισαγωγή, όπως BIMcollab ↔ Solibri.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = process.env.SELIDA_PUBLIC ? resolve(process.env.SELIDA_PUBLIC) : resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.stoixeia('1')?.length > 1`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const G1 = '0123456789abcdefABCDEF', G2 = '1123456789abcdefABCD_$';
const GUID_A = '00000000-0000-4000-8000-00000000000a', GUID_B = '00000000-0000-4000-8000-00000000000b';

// Φτιάχνει στη σελίδα ένα .bcfzip με τον εξαγωγέα της και το «ανεβάζει» στο κρυφό <input type=file>, όπως ο χρήστης.
const eisagage = (s, kodikas, onoma = 'themata.bcfzip') => s.trexe(`
  const V = await import('/v3/index.js');
  const bytes = await (async () => { ${kodikas} })();
  const dt = new DataTransfer(); dt.items.add(new File([bytes], ${JSON.stringify(onoma)}));
  const inp = document.querySelector('#v3thif'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
  return true;`);
const THEMA = (guid, titlos, gid) => `V.themaDiorthosis({ guid: '${guid}', titlos: '${titlos}', stoixeia: ['${gid}'], opsi: __v3.opsi.pare('${titlos}'),
  syggrafeas: 'BIMcollab', ypefthynos: 'Α' })`;
const minima = s => s.trexe(`return document.querySelector('#v3thmsg').textContent;`);
const titloi = s => s.trexe(`return [...document.querySelectorAll('#v3thl .v3-themata-anoixe')].map(e => e.textContent);`);

test('εισαγωγή .bcfzip: κουμπί στο πάνελ, θέματα στην ίδια λίστα, διπλά / χωρίς όψη παραλείπονται, άκυρο αρχείο = μήνυμα', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true, dedomena3d: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await s.trexe(`const f = __v3.stoixeia('1'); f[0].gid = '${G1}'; f[1].gid = '${G2}'; return true;`);
    await s.perimene(`!document.querySelector('#v3thi').hidden`, 'το κουμπί εισαγωγής φάνηκε (το module έχει eisagogiBcf)');
    assert.deepEqual(await s.trexe(`const b = document.querySelector('#v3thi'), i = document.querySelector('#v3thif');
      return { keimeno: b.textContent, typos: b.type, dipla: b.previousElementSibling?.id, accept: i.accept, krymmeno: i.hidden, etiketa: i.getAttribute('aria-label') };`),
    { keimeno: 'Εισαγωγή .bcfzip', typos: 'button', dipla: 'v3thb', accept: '.bcfzip,.bcf,.zip', krymmeno: true, etiketa: 'Αρχείο BCF για εισαγωγή' },
    'δίπλα στην «Εξαγωγή .bcfzip», με <input type=file> που δέχεται BCF');

    // 1) δύο θέματα 3D από άλλο πρόγραμμα → μπαίνουν και τα δύο, με τη σειρά του αρχείου
    await eisagage(s, `return V.bcfzip([${THEMA(GUID_A, 'Σύγκρουση δοκού με αεραγωγό', G1)}, ${THEMA(GUID_B, 'Ύψος στηθαίου', G2)}]);`);
    await s.perimene(`/^Εισαγωγή BCF/.test(document.querySelector('#v3thmsg').textContent)`, 'η σύνοψη της εισαγωγής');
    assert.equal(await minima(s), 'Εισαγωγή BCF 3.0: μπήκαν 2.');
    await s.perimene(`document.querySelectorAll('#v3thl .v3-themata-anoixe').length === 2`, 'τα δύο θέματα στη λίστα');
    assert.deepEqual((await titloi(s)).sort(), ['Σύγκρουση δοκού με αεραγωγό', 'Ύψος στηθαίου'].sort());
    assert.equal(await s.trexe(`return !document.querySelector('#v3th').hidden;`), true, 'το πάνελ ανοίγει για να φανούν');

    // 2) το ίδιο αρχείο ξανά → τίποτα δεν διπλασιάζεται· θέμα χωρίς όψη (μόνο κείμενο) δεν μπαίνει, μετριέται
    await eisagage(s, `const t = ${THEMA(GUID_A, 'Σύγκρουση δοκού με αεραγωγό', G1)};
      // σκέτο θέμα (χωρίς όψη), όπως τα βγάζει ο εξαγωγέας για θέματα ελέγχου ΝΟΚ
      const x = { v: 1, guid: '00000000-0000-4000-8000-00000000000c', sovarotita: 'Μικρό', typos: 'Θέμα μοντέλου', katastasi: 'Ανοιχτό', titlos: 'Χωρίς όψη',
        kanonas: { kodikos: 'ΟΝΟΜ-01', arthro: 'ΝΟΚ άρθ. 11', syndesmoi: [] }, ypefthynos: 'Α', syggrafeas: 'BCF', dimiourgia: '2026-12-22T10:00:00+02:00', perigrafi: null, stoixeia: [] };
      return V.bcfzip([t, x]);`, 'xana.bcfzip');
    await s.perimene(`/υπήρχαν ήδη/.test(document.querySelector('#v3thmsg').textContent)`, 'η σύνοψη της δεύτερης εισαγωγής');
    assert.equal(await minima(s), 'Εισαγωγή BCF 3.0: μπήκαν 0 · 1 υπήρχαν ήδη · 1 χωρίς όψη ή στοιχεία δεν μπήκαν · 1 προειδοποιήσεις (κονσόλα).');
    assert.equal((await titloi(s)).length, 2, 'κανένα διπλό, κανένα θέμα χωρίς 3D');

    // 3) άκυρο αρχείο → μήνυμα, η λίστα μένει ίδια
    await eisagage(s, `return new TextEncoder().encode('όχι zip');`, 'lathos.bcfzip');
    await s.perimene(`/απέτυχε/.test(document.querySelector('#v3thmsg').textContent)`, 'μήνυμα αποτυχίας');
    assert.match(await minima(s), /^Η εισαγωγή απέτυχε: /);
    assert.doesNotMatch(await minima(s), /ΘΕΜ-BCF:/, 'χωρίς το εσωτερικό πρόθεμα');
    assert.equal((await titloi(s)).length, 2);

    const konsola = s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process|Εισαγωγή BCF: προειδοποιήσεις|SfalmaBcf|ΘΕΜ-BCF/i.test(k));
    assert.deepEqual(konsola, []);
  } finally { await s.kleise(); }
});
