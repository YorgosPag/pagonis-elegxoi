// ΣΥΓ-09 και ΘΕΜ-BCF-ΕΙΣ-01, στην αληθινή σελίδα σε Chromium: η σύνδεση των δύο στο ΕΛΕΓΧΟΙ.html.
// ΣΥΓ-09: πίνακας «Πληρότητα IDS» στο μενού Χρωματισμός (πριν από την αποθήκευση)· χωρίς αποτέλεσμα (IDS_APOT = null)
// «Δεν υπάρχουν δεδομένα IDS» και ανενεργό κουμπί· με αποτέλεσμα: χρωματισμός, υπόμνημα και κάρτα «Ελλείψεις IDS» πριν από
// τις ενέργειες της κάρτας, μία μόνο. BCF: το κουμπί «Εισαγωγή .bcfzip» φαίνεται και το αρχείο δέχεται .bcfzip/.bcf/.zip.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { PROEPILOGI } from '../../public/proepilogi.js';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const gid = (f, i) => `0Pgh${f}x${i}`.padEnd(22, 'Q');
const APOT = JSON.stringify({ ekdosi_sxhmatos: 1, protypo: 'buildingSMART IDS 1.0', synopsi: { katastasi: 'apotyxia', prodiagrafes: 1, stoixeia: 2, stoixeia_me_elleipseis: 1 },
  prodiagrafes: [{ kodikos: 'S001', onoma: 'X', apaitiseis: [{ kodikos: 'S001-A01', perigrafi: 'Pset_ColumnCommon.LoadBearing' }] }],
  stoixeia: { [gid(1, 0)]: { klasi: 'IfcColumn', katastasi: 'apotyxia', prodiagrafes: ['S001'], elleipseis: [{ prodiagrafi: 'S001', apaitisi: 'S001-A01', aitia: 'missing', aitia_el: 'Λείπει' }] },
    [gid(1, 1)]: { klasi: 'IfcWall', katastasi: 'epityxia', prodiagrafes: ['S001'], elleipseis: [] } } });
// το ids_apotelesma.json στη βάση, όπως το γράφει το dedomena3d.mjs ({sha, json}, sha256 του κειμένου)· η σελίδα το
// διαβάζει με τον ΙΔΙΟ φορτωτή (DED.ids(), έλεγχος sha256). sha = άλλο sha256 για το τεστ του λάθους.
const shaK = t => createHash('sha256').update(t, 'utf8').digest('hex');
const meIds = (json, sha = shaK(json)) => ({ ...pseytikiVasi({ dedomena3d: true }), [`dedomena3d/${PROEPILOGI}/ids`]: { sha, json } });
const v3hook = k => k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;");
const kath = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));
const K = `window.__k = r => [...r.childNodes].filter(x => x.nodeName !== 'STYLE').map(x => x.textContent).join('');`;

test('ΣΥΓ-09: χωρίς ids στη βάση ⇒ πίνακας «Δεν υπάρχουν δεδομένα IDS» στον Χρωματισμό', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ dedomena3d: true }), query: '?provoli=3d', allagi: (p, k) => p === '/index.html' ? v3hook(k) : k });
  try {
    await s.perimene(FORTOSE);
    await s.perimene(`document.querySelector('#v3xr .v3-ids')`, 'πίνακας IDS στο μενού Χρωματισμός');
    assert.deepEqual(await s.trexe(`const r = document.querySelector('#v3xr .v3-ids'); return [r.querySelector('[role=status]').textContent, r.querySelector('.v3-ids-xromatismos').disabled, document.querySelectorAll('.v3-ids').length];`), ['Δεν υπάρχουν δεδομένα IDS', true, 1]);
    assert.equal(await s.trexe(`const k=[...document.querySelector('#v3xr').children]; return k.indexOf(document.querySelector('#v3xr .v3-ids')) < k.indexOf(document.querySelector('#v3xr .v3xr-apoth'));`), true, 'πριν από την αποθήκευση');
    assert.deepEqual(await s.trexe(`const b = document.querySelector('#v3thi'), f = document.querySelector('#v3thif'); return [!!b && !b.hidden, f && f.accept, f && f.type];`),
      [true, '.bcfzip,.bcf,.zip', 'file'], 'BCF: κουμπί εισαγωγής ορατό (υπάρχει το M.eisagogiBcf)');
    assert.deepEqual(kath(s), []);
  } finally { await s.kleise(); }
});

test('ΣΥΓ-09: με ids στη βάση ⇒ χρωματισμός, υπόμνημα, κάρτα ελλείψεων', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: meIds(APOT), query: '?provoli=3d', allagi: (p, k) => p === '/index.html' ? v3hook(k) : k });
  try {
    await s.perimene(FORTOSE); await s.trexe(K);
    await s.perimene(`!document.querySelector('#v3xr .v3-ids-xromatismos')?.disabled`, 'κουμπί ενεργό');
    assert.equal(await s.trexe(`return document.querySelector('#v3xr .v3-ids [role=status]').textContent;`), '1 από 2 ελεγμένα στοιχεία με ελλείψεις. ' + await s.trexe(`return (await import('/v3/ids_plirotita.js')).KEIMENA_IDS.loipa;`), 'σύνοψη από τη βάση');
    await s.trexe(`document.querySelector('#v3xr .v3-ids-xromatismos').click();`);
    await s.perimene(`__v3.kanones.synolo()?.onoma === 'Πληρότητα IDS'`, 'χρωματισμός');
    await s.perimene(`document.querySelector('#v3xr .v3-ypomnima-kanonas[data-thesi="0"]')`, 'υπόμνημα');
    await s.trexe(`document.querySelector('#v3xr .v3-ypomnima-kanonas[data-thesi="0"]').click();`);
    await s.perimene(`/Ελλείψεις IDS \\(1\\)/.test(__k(document.querySelector('#info .v3-ids-karta') || document.createElement('i')))`, 'κάρτα με ελλείψεις');
    assert.equal(await s.trexe(`const e=document.querySelector('#info .v3-ids-karta'); return e.nextElementSibling?.classList.contains('v3-karta-energeies') ?? null;`), true, 'πριν από τις ενέργειες');
    assert.equal(await s.trexe(`return document.querySelectorAll('#info .v3-ids-karta').length;`), 1);
    assert.deepEqual(kath(s), []);
  } finally { await s.kleise(); }
});

test('ΣΥΓ-09: ids με λάθος sha256 ⇒ δεν χρησιμοποιείται («Δεν υπάρχουν δεδομένα IDS»)', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: meIds(APOT, 'a'.repeat(64)), query: '?provoli=3d', allagi: (p, k) => p === '/index.html' ? v3hook(k) : k });
  try {
    await s.perimene(FORTOSE);
    await s.perimene(`document.querySelector('#v3xr .v3-ids')`, 'πίνακας IDS');
    for (let i = 0; i < 100 && !s.konsola.some(k => /Δεδομένα 3D \(ids\)/.test(k)); i++) await new Promise(r => setTimeout(r, 100));
    assert.deepEqual(await s.trexe(`const r = document.querySelector('#v3xr .v3-ids'); return [r.querySelector('[role=status]').textContent, r.querySelector('.v3-ids-xromatismos').disabled];`), ['Δεν υπάρχουν δεδομένα IDS', true]);
    assert.ok(s.konsola.some(k => /Δεδομένα 3D \(ids\)/.test(k) && /sha256/.test(k)), 'προειδοποίηση για το sha256 στην κονσόλα: ' + JSON.stringify(s.konsola));
  } finally { await s.kleise(); }
});
