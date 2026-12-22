// ΣΥΓ-08 (#385), στην αληθινή σελίδα σε Chromium: τα έγγραφα του στοιχείου (IfcDocumentReference) στην κάρτα του 3D,
// κάτω από τις «Ιδιότητες IFC», από το ΙΔΙΟ index του κοινού φορτωτή (/dedomena3d/<έργο>/index). Σύνδεσμοι μόνο http/https,
// σε νέα καρτέλα με rel=noopener· άλλη επιλογή = άλλα έγγραφα (όχι διπλή ενότητα)· πολλαπλή επιλογή = καμία ενότητα·
// χωρίς έγγραφα στο IFC: «δεν υπάρχουν δεδομένα εγγράφων IFC».
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);

const epilexe = (s, orofos, id) => s.trexe(`__v3.epilogi.polla([{ orofos: '${orofos}', id: ${id} }], 'nea'); return true;`);
const ETOIMO = `(() => { const r = document.querySelector('#info .v3-eggrafa'); return r && !r.hidden && !/Φόρτωση/.test(r.textContent); })()`;
const enotita = s => s.trexe(`const r = document.querySelector('#info .v3-eggrafa'); if (!r) return null;
  return { titlos: r.querySelector('h3').textContent, plithos: document.querySelectorAll('#info .v3-eggrafa').length,
    syndesmoi: [...r.querySelectorAll('a')].map(a => ({ onoma: a.textContent, href: a.getAttribute('href'), target: a.target, rel: a.rel })),
    onomata: [...r.querySelectorAll('.v3-eggrafa-onoma')].map(e => e.textContent), minyma: r.querySelector('.v3-eggrafa-minyma')?.textContent ?? null,
    metaIfc: !!(r.closest('.k5-egg')?.previousElementSibling?.classList.contains('k5-ifc')) };`);

test('έγγραφα στοιχείου: σύνδεσμοι http/https κάτω από τις ιδιότητες IFC · αλλαγή επιλογής · πολλαπλή επιλογή', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true, dedomena3d: true, eggrafa: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    // ο τοίχος του 1ου ορόφου: 2 έγγραφα· η «Τεχνική περιγραφή» σύνδεσμος, ο javascript: μόνο κείμενο
    await epilexe(s, 1, 1);
    await s.perimene(ETOIMO);
    let e = await enotita(s);
    assert.equal(e.titlos, 'Έγγραφα (2)');
    assert.equal(e.metaIfc, true, 'η ενότητα μπαίνει αμέσως μετά τις «Ιδιότητες IFC»');
    assert.deepEqual(e.syndesmoi, [{ onoma: 'Τεχνική περιγραφή', href: 'https://example.com/tp.pdf', target: '_blank', rel: 'noopener noreferrer' }]);
    assert.ok(e.onomata.includes('Κακός σύνδεσμος'), `το έγγραφο με javascript: φαίνεται ως κείμενο: ${e.onomata}`);
    assert.equal(await s.trexe(`return [...document.querySelectorAll('#info a')].filter(a => /^\\s*javascript:/i.test(a.getAttribute('href') || '')).length;`), 0);
    assert.match(await s.trexe(`return document.querySelector('#info .v3-eggrafa').textContent;`), /ΤΠ-01/, 'αναγνωριστικό εγγράφου');

    // άλλη επιλογή: η κολώνα έχει το δικό της έγγραφο· μία μόνο ενότητα
    await epilexe(s, 1, 0);
    await s.perimene(`${ETOIMO} && /Σχέδιο κολώνας/.test(document.querySelector('#info .v3-eggrafa').textContent)`);
    e = await enotita(s);
    assert.equal(e.titlos, 'Έγγραφα (1)');
    assert.equal(e.plithos, 1);
    assert.deepEqual(e.syndesmoi.map(x => x.href), ['https://example.com/k.pdf']);

    // στοιχείο χωρίς έγγραφα (2ος όροφος)
    await epilexe(s, 2, 1);
    await s.perimene(`${ETOIMO} && /δεν έχει έγγραφα/.test(document.querySelector('#info .v3-eggrafa').textContent)`);
    assert.equal((await enotita(s)).titlos, 'Έγγραφα (0)');

    // πολλαπλή επιλογή: καμία ενότητα εγγράφων (όπως οι ιδιότητες IFC)
    await s.trexe(`__v3.epilogi.polla([{ orofos: '1', id: 0 }, { orofos: '1', id: 1 }], 'nea'); return true;`);
    await s.perimene(`!document.querySelector('#info .k5-ifc')`);
    assert.equal(await s.trexe(`return document.querySelectorAll('#info .v3-eggrafa').length;`), 0);

    // πληκτρολόγιο: ο σύνδεσμος παίρνει εστίαση (WCAG 2.1.1)
    await epilexe(s, 1, 1);
    await s.perimene(`${ETOIMO} && document.querySelector('#info .v3-eggrafa a')`);
    assert.equal(await s.trexe(`const a = document.querySelector('#info .v3-eggrafa a'); a.focus(); return document.activeElement === a;`), true);
  } finally { await s.kleise(); }
});

test('έγγραφα στοιχείου: δεδομένα 3D χωρίς έγγραφα στο IFC → «δεν υπάρχουν δεδομένα εγγράφων IFC», οι ιδιότητες δουλεύουν', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true, dedomena3d: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(FORTOSE);
    await epilexe(s, 1, 1);
    await s.perimene(ETOIMO);
    const e = await enotita(s);
    assert.equal(e.minyma, 'δεν υπάρχουν δεδομένα εγγράφων IFC');
    assert.equal(e.syndesmoi.length, 0);
    await s.perimene(`document.querySelectorAll('#info .k5-ifc details').length === 3`);
  } finally { await s.kleise(); }
});
