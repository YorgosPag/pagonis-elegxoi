// ΣΥΓ-09 (3D) (#405), στην αληθινή σελίδα σε Chromium: ο πίνακας «Πληρότητα IDS» (ids_plirotita.js) πάνω στον viewer v3
// και στο υπόμνημα του ΣΥΓ-02. Χωρίς δεδομένα ⇒ καθαρή ένδειξη και ανενεργό κουμπί. Με (συνθετικό) αποτέλεσμα IDS ⇒
// Space στο κουμπί ⇒ χρωματισμός μέσω v3.kanones, υπόμνημα με σήματα και πλήθη, κάρτα με τις ελλείψεις.
// Το ΕΛΕΓΧΟΙ.html ΔΕΝ αλλάζει εδώ: το module στήνεται στη σελίδα από το τεστ (τη σύνδεση την κάνει ο Claude).
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const katharh = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));
const gidIfc = (f, i) => `0Pgh${f}x${i}`.padEnd(22, 'Q');   // όπως στο selida_pseytika.mjs (dedomena3d: true)
// Συνθετικό αποτέλεσμα στη μορφή του ids_apotelesma.schema.json: κολώνα 1ου ελλιπής, τοίχος 1ου πλήρης, τα άλλα δεν ελέγχθηκαν
const APOTELESMA = JSON.stringify({
  ekdosi_sxhmatos: 1, protypo: 'buildingSMART IDS 1.0', synopsi: { katastasi: 'apotyxia', prodiagrafes: 1, stoixeia: 2, stoixeia_me_elleipseis: 1 },
  prodiagrafes: [{ kodikos: 'S001', onoma: 'Φέροντα με LoadBearing', apaitiseis: [{ kodikos: 'S001-A01', perigrafi: 'Pset_ColumnCommon.LoadBearing' }] }],
  stoixeia: {
    [gidIfc(1, 0)]: { klasi: 'IfcColumn', katastasi: 'apotyxia', prodiagrafes: ['S001'], elleipseis: [{ prodiagrafi: 'S001', apaitisi: 'S001-A01', aitia: 'missing', aitia_el: 'Λείπει η ιδιότητα LoadBearing' }] },
    [gidIfc(1, 1)]: { klasi: 'IfcWall', katastasi: 'epityxia', prodiagrafes: ['S001'], elleipseis: [] },
  },
});
const STISE = `const I = await import('./v3/ids_plirotita.js'), { ypomnimaUI } = await import('./v3/ypomnima_ui.js');
  const d = document.createElement('div'); d.id = 'dokimi-ids'; document.body.prepend(d);
  window.__ypomnima = ypomnimaUI(d, __v3);
  window.__ids = I.idsUI(d, __v3);
  window.__karta = I.elleipseisUI(d);
  window.__keimeno = r => [...r.childNodes].filter(x => x.nodeName !== 'STYLE').map(x => x.textContent).join('');
  window.__I = I; window.__epil = null; __v3.on('epilogi', e => { window.__epil = e; });`;

test('πληρότητα IDS στη σελίδα: χωρίς δεδομένα ⇒ ένδειξη · Space ⇒ χρωματισμός ΣΥΓ-02 με υπόμνημα και πλήθη · κάρτα ελλείψεων', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ dedomena3d: true }), query: '?provoli=3d', allagi });
  const space = async () => { for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: ' ', code: 'Space', windowsVirtualKeyCode: 32, ...(type === 'keyDown' ? { text: ' ' } : {}) }); };
  try {
    await s.perimene(FORTOSE);
    await s.trexe(STISE);
    // 1. χωρίς δεδομένα IDS (σήμερα: το αποτέλεσμα δεν φτάνει στη βάση, ΕΡΩΤ-01 #404)
    assert.deepEqual(await s.trexe(`const r = __ids.riza; return [r.querySelector('[role=status]').textContent, r.querySelector('.v3-ids-xromatismos').disabled];`),
      ['Δεν υπάρχουν δεδομένα IDS', true]);
    assert.equal(await s.trexe(`return __karta.dixe(null, ${JSON.stringify(gidIfc(1, 0))}), __keimeno(__karta.riza);`), 'Ελλείψεις IDSΔεν υπάρχουν δεδομένα IDS');

    // 2. με αποτέλεσμα: εστίαση με Tab-σειρά (εγγενές κουμπί) και Space
    await s.trexe(`__ids.vale(__I.egkyroApotelesmaIds(JSON.parse(${JSON.stringify(APOTELESMA)}))); document.querySelector('.v3-ids-xromatismos').focus();`);
    assert.equal(await s.trexe(`return document.activeElement.classList.contains('v3-ids-xromatismos');`), true);
    assert.equal(await s.trexe(`return document.activeElement.matches(':focus-visible') ? getComputedStyle(document.activeElement).outlineStyle : 'solid';`), 'solid', 'ορατή εστίαση');
    await space();
    await s.perimene(`__v3.kanones.synolo()?.onoma === 'Πληρότητα IDS'`, 'Space: χρωματισμός IDS');
    assert.equal(await s.trexe(`return document.activeElement.getAttribute('aria-pressed');`), 'true');
    await s.perimene(`__ypomnima.riza.querySelectorAll('.v3-ypomnima-kanonas').length === 3`, 'υπόμνημα του ΣΥΓ-02');
    const grammes = await s.trexe(`return [...__ypomnima.riza.querySelectorAll('.v3-ypomnima-kanonas')].map(b => [b.querySelector('.v3-ypomnima-keimeno').textContent, b.querySelector('.v3-ypomnima-plithos').textContent, getComputedStyle(b.querySelector('.v3-ypomnima-deigma')).backgroundColor]);`);
    assert.deepEqual(grammes.map(g => g[0]), ['✕ Με ελλείψεις', '✓ Πλήρες', 'Λοιπά'], 'σήμα + κείμενο, όχι μόνο χρώμα');
    assert.deepEqual(grammes.map(g => g[2]), ['rgb(213, 94, 0)', 'rgb(0, 158, 115)', 'rgb(160, 164, 168)']);
    assert.equal(grammes[0][1], '1'); assert.equal(grammes[1][1], '1');
    assert.ok(Number(grammes[2][1]) >= 1, `μη ελεγμένα στα «Λοιπά»: ${grammes[2][1]}`);

    // 3. κλικ στη γραμμή «Με ελλείψεις» ⇒ επιλέγεται η κολώνα του 1ου
    await s.klik('.v3-ypomnima-kanonas[data-thesi="0"]');
    await s.perimene(`window.__epil?.ola?.length === 1`, 'επιλογή του στοιχείου με ελλείψεις');

    // 4. η κάρτα
    const karta = await s.trexe(`__karta.dixe(__I.egkyroApotelesmaIds(JSON.parse(${JSON.stringify(APOTELESMA)})), ${JSON.stringify(gidIfc(1, 0))}); return __keimeno(__karta.riza);`);
    assert.match(karta, /Ελλείψεις IDS \(1\)/);
    assert.match(karta, /Απαίτηση S001-A01: Pset_ColumnCommon\.LoadBearing · Αιτία: Λείπει η ιδιότητα LoadBearing/);

    // 5. ξανά Space ⇒ καθάρισμα
    await s.trexe(`document.querySelector('.v3-ids-xromatismos').focus();`);
    await space();
    await s.perimene(`__v3.kanones.synolo() === null`, 'Space: τέλος χρωματισμού');
    assert.deepEqual(katharh(s), []);
  } finally { await s.kleise(); }
});
