// 3D-ΜΕΣΑ-01 (#44) φάση 4, στην αληθινή σελίδα σε Chromium: «Μπες μέσα» ανά διαμέρισμα στον πίνακα «Δόμηση ανά διαμέρισμα».
// Ταίριασμα με το Name του IfcSpace (ακριβής ισότητα, #383). Κλικ από την κάτοψη ⇒ ανοίγει το 3D και μπαίνει στο μεγαλύτερο δωμάτιο
// του διαμερίσματος, σε ύψος ματιού· διαμέρισμα χωρίς χώρο στο μοντέλο ⇒ ανενεργό κουμπί με tooltip· γραμμή συνόλου ⇒ χωρίς κουμπί.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const KOUMPI = kwd => `#ftab2 .v3-mesa-akinito[data-akinito="${kwd}"]`;
const MESA = '.v3-mesa-mesa';
const katharh = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

test('«Μπες μέσα» ανά διαμέρισμα: κλικ από την κάτοψη ⇒ 3D, μέσα στο μεγαλύτερο δωμάτιο· χωρίς χώρο ⇒ ανενεργό', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ akinita: true }), allagi });
  const attr = (kwd, a) => s.trexe(`return document.querySelector(${JSON.stringify(KOUMPI(kwd))})?.getAttribute(${JSON.stringify(a)}) ?? null;`);
  try {
    // πριν από το 3D: στήλη «3D», κουμπί σε κάθε διαμέρισμα, ενεργό (ο όροφος δεν έχει φορτωθεί ακόμη), όχι στη γραμμή συνόλου
    await s.perimene(`document.querySelector(${JSON.stringify(KOUMPI('A-DI-1.01'))})`, 'κουμπί στον πίνακα');
    assert.equal(await s.trexe(`return document.body.classList.contains('prov-3d');`), false, 'ξεκινά από την κάτοψη');
    const [epikef, plithos, synolo] = await s.trexe(`const t = document.querySelector('#ftab2');
      return [t.rows[0].lastElementChild.textContent, t.querySelectorAll('.v3-mesa-akinito').length, t.rows[3].lastElementChild.children.length];`);
    assert.deepEqual([epikef, plithos, synolo], ['3D', 2, 0]);
    assert.equal(await attr('A-DI-1.02', 'aria-disabled'), 'false', 'άγνωστο ακόμη ⇒ ενεργό');

    // κλικ ⇒ 3D, μέσα στο ΜΕΓΑΛΥΤΕΡΟ δωμάτιο (A-DI-1.01-01: x 0,5…4,6), 1,60 πάνω από το δάπεδο του 1ου ορόφου
    await s.klik(KOUMPI('A-DI-1.01'));
    await s.perimene(`document.body.classList.contains('prov-3d') && window.__v3 && !document.querySelector(${JSON.stringify(MESA)}).hidden`, 'μέσα στο διαμέρισμα');
    await s.perimene('Math.abs(__v3.kamera.katastasi().thesi[1] - 1.7) < 0.05', 'ύψος ματιού');
    const k = await s.trexe('return __v3.kamera.katastasi();');
    assert.equal(k.provoli, 'prooptiki');
    assert.ok(k.thesi[0] > 0.5 && k.thesi[0] < 4.6 && k.thesi[2] > -9.6 && k.thesi[2] < -0.4, `μέσα στο μεγαλύτερο δωμάτιο: ${k.thesi}`);

    // μετά τη φόρτωση του ορόφου: το A-DI-1.02 (δεν υπάρχει IfcSpace με αυτό το kod) ανενεργό, με το tooltip του #383
    await s.perimene(`document.querySelector(${JSON.stringify(KOUMPI('A-DI-1.02'))}).getAttribute('aria-disabled') === 'true'`, 'ανενεργό χωρίς χώρο');
    assert.equal(await attr('A-DI-1.02', 'title'), 'Ο χώρος του ακινήτου δεν υπάρχει στο μοντέλο');
    assert.equal(await attr('A-DI-1.01', 'aria-disabled'), 'false');

    // έξω, και κλικ στο ανενεργό: η κάμερα δεν κινείται, δεν μπαίνει πουθενά
    await s.klik('.v3-mesa-exodos');
    await s.perimene(`document.querySelector(${JSON.stringify(MESA)}).hidden`, 'έξοδος');
    await s.perimene('__v3.kamera.katastasi().thesi[1] > 3', 'πίσω στην όψη πριν');
    // η επιστροφή είναι κίνηση: περιμένουμε να σταθεί η κάμερα πριν κρατήσουμε τη θέση (αλλιώς το «πριν» είναι στη μέση της)
    await s.perimene(`(() => { const t = JSON.stringify(__v3.kamera.katastasi().thesi), ok = t === window.__mesaProhgoumeni; window.__mesaProhgoumeni = t; return ok; })()`, 'κάμερα σταθερή');
    await new Promise(r => setTimeout(r, 300));
    await s.perimene(`(() => { const t = JSON.stringify(__v3.kamera.katastasi().thesi), ok = t === window.__mesaProhgoumeni; window.__mesaProhgoumeni = t; return ok; })()`, 'κάμερα σταθερή');
    const prin = await s.trexe('return __v3.kamera.katastasi().thesi;');
    await s.trexe(`document.querySelector(${JSON.stringify(KOUMPI('A-DI-1.02'))}).click();`);
    await new Promise(r => setTimeout(r, 500));
    assert.equal(await s.trexe(`return document.querySelector(${JSON.stringify(MESA)}).hidden;`), true);
    assert.deepEqual(await s.trexe('return __v3.kamera.katastasi().thesi;'), prin);
    assert.deepEqual(katharh(s), []);
  } finally { await s.kleise(); }
});

test('σελίδα χωρίς πίνακα διαμερισμάτων: καμία στήλη «Μπες μέσα»', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ xoroi: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`);
    assert.equal(await s.trexe(`return document.querySelectorAll('.v3-mesa-akinito').length;`), 0);
    assert.deepEqual(katharh(s), []);
  } finally { await s.kleise(); }
});
