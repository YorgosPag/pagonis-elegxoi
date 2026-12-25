// ΣΧΕΔ-ΕΝΙΑΙΟ-20 (ADR-0017, «Έλεγχος»): στις ΑΛΗΘΙΝΕΣ σελίδες κάθε κουμπί έχει όνομα· όποιο δείχνει σκέτο σύμβολο έχει και υπόδειξη.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida } from './selida_chromium.mjs';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');

async function anoixeElegxous(platos) {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), platos, ypsos: 900 });
  try {
    await s.perimene(`document.querySelector('.v3bar .k-perissotera')`, 'η γραμμή εργαλείων συνδέθηκε');
    await s.klik('[data-p="3d"]');
    await s.perimene(`!document.querySelector('#v3p').hidden && document.querySelector('#v3msg').hidden && !document.querySelector('#v3kam').hidden`);
    return s;
  } catch (e) { await s.kleise(); throw e; }
}

/** Τα κουμπιά (και τα κρυφά) χωρίς όνομα, ή με σκέτο σύμβολο χωρίς υπόδειξη. Κουμπί [hidden] χωρίς κείμενο και εικονίδιο: η σελίδα το γεμίζει όταν έρθουν τα δεδομένα (έκδοση). */
const elleipi = s => s.trexe(`const { koumpiSymvolo } = await import('/v3/grammi_ergaleion.js'), lexi = t => /[\\p{L}\\p{N}]/u.test(t ?? '');
  return [...document.querySelectorAll('button')].filter(b => !(b.hidden && !b.textContent.trim() && !b.querySelector('svg'))).flatMap(b => {
    const onoma = b.getAttribute('aria-label') || b.textContent || b.title, poio = b.id || b.className || b.parentElement.id;
    if (!lexi(onoma)) return ['χωρίς όνομα: ' + poio];
    return lexi(b.textContent) || b.title || b.dataset.entoli || koumpiSymvolo(b) ? [] : ['χωρίς υπόδειξη: ' + poio];
  });`);
const ypodeixi = s => s.trexe(`const t = document.querySelector('#v3-tip'); return t.hidden ? null : t.textContent;`);

for (const [selida, anoixe] of [['ελέγχων', anoixeElegxous], ['μελέτης', anoixeMeleti]]) {
  for (const platos of [1500, 390]) {
    test(`σελίδα ${selida} ${platos} px: κανένα κουμπί χωρίς όνομα ή χωρίς υπόδειξη`, EPILOGES, async () => {
      const s = await anoixe(platos);
      try {
        await s.perimene(`document.querySelector('[data-entoli] .v3-eik') && document.querySelector('#v3-tip')`, 'το μητρώο στόλισε τα κουμπιά');
        assert.deepEqual(await elleipi(s), []);
      } finally { await s.kleise(); }
    });
  }
}

test('υπόδειξη σε κουμπί με σκέτο σύμβολο: ποντίκι και πληκτρολόγιο, Esc την κλείνει, χωρίς διπλή ανάγνωση', EPILOGES, async () => {
  const s = await anoixeMeleti(1500);
  try {
    await s.perimene(`document.querySelector('#v3-tip')`, 'η γραμμή εργαλείων συνδέθηκε');
    await s.klik('.views #v2');   // στο 3D ο καμβάς είναι πάνω από το «+» της κάτοψης
    const k = await s.trexe(`const r = document.querySelector('#zin').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 };`);
    await s.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...k });
    await s.perimene(`document.querySelector('#v3-tip').textContent === 'Μεγέθυνση' && !document.querySelector('#v3-tip').hidden`, 'η υπόδειξη του «+» άνοιξε με το ποντίκι', 5_000);
    assert.equal(await s.trexe(`return document.querySelector('#zin').getAttribute('aria-describedby');`), null);
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    assert.equal(await ypodeixi(s), null);
    await s.trexe(`document.querySelector('#zout').focus();`);
    assert.equal(await ypodeixi(s), 'Σμίκρυνση');
    // κουμπί του μητρώου: όπως πριν, με aria-describedby όσο φαίνεται η υπόδειξη
    await s.trexe(`document.querySelector('#meas').focus();`);
    assert.equal(await s.trexe(`return document.querySelector('#meas').getAttribute('aria-describedby');`), 'v3-tip');
  } finally { await s.kleise(); }
});
