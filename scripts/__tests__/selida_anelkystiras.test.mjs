// ΚΙΝ-03 (εισιτήριο 710) στην αληθινή σελίδα, σε Chromium, με ψεύτικα δεδομένα: θάλαμος ανελκυστήρα (IfcTransportElement.ELEVATOR,
// PRISMATIC κατακόρυφη στο `arth`) ανεβαίνει με το anelkystiresOrofon πάνω στον v3 της σελίδας, σταματά ΑΚΡΙΒΩΣ στη στάθμη
// του 2ου ορόφου (χωρίς υπέρβαση σε κανένα καρέ) και ξαναγυρίζει στο ισόγειο. Η διεπαφή (▲ / ▼ / επιλογή) με native, εστιάσιμα στοιχεία.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
// window.__v3 και ο ελεγκτής που φτιάχνει η ίδια η σελίδα (window.__ANL)· η σύνδεση και η ομάδα #kinAnelk είναι της σελίδας (εισιτήριο 724)
const SYNDESI = 'U.syndeseAnelkystiraSelida(T, v3, document))';
const allagi = (p, k) => {
  if (p !== '/index.html') return k;
  assert.equal(k.split(SYNDESI).length, 2, 'η σελίδα συνδέει τον ανελκυστήρα ακριβώς μία φορά');
  return k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;")
    .replace(SYNDESI, 'U.syndeseAnelkystiraSelida(T, v3, document).then(r => (window.__ANL = r)))');
};
/** Τα στοιχεία της ομάδας που φαίνονται (όχι hidden, με διαστάσεις). */
const ORATA = `return [...document.querySelectorAll('#kinAnelk button, #kinAnelk select')].filter(x => x.getClientRects().length).map(x => x.getAttribute('aria-label'));`;

/** Το κάτω άκρο (κόσμος, Y) του θαλάμου του ορόφου 1, από τα πλέγματα του v3. */
const KATO_Y = `
  const T = await import('three');
  const rec = __v3.eswteriko.FL.get('1'), i = rec.feats.findIndex(f => f.gid === 'thalamos-1' || (Array.isArray(f.gid) && f.gid[0] === 'thalamos-1'));
  let y = Infinity; const v = new T.Vector3();
  for (const m of rec.meshes) {
    const g = m.geometry, id = g.getAttribute('fid') || g.getAttribute('_feature_id_0'), pos = g.getAttribute('position');
    if (!id || !pos) continue;
    m.updateMatrixWorld(true);
    for (let k = 0; k < pos.count; k++) if (Math.round(id.getX(k)) === i) y = Math.min(y, v.fromBufferAttribute(pos, k).applyMatrix4(m.matrixWorld).y);
  }
  return y;`;

test('ΚΙΝ-03: ο ανελκυστήρας ανεβαίνει ομαλά στον 2ο, σταματά ακριβώς στη στάθμη και κατεβαίνει από την επιλογή', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ anelkystiras: true }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.eswteriko?.FL?.get('1')?.meshes?.length`);
    // Η ομάδα και η σύνδεση είναι της σελίδας (εισιτήριο 724)· το τεστ μόνο καταγράφει τα καρέ
    await s.perimene(`window.__ANL && document.querySelectorAll('#kinAnelk option').length === 2`);
    await s.trexe(`window.__KARE = [];`);
    assert.equal(await s.trexe(`return __ANL.c.plithos();`), 1, 'ο θάλαμος βρέθηκε');
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#kinAnelk option')].map(o => o.textContent);`),
      ['1ος όροφος (+0,00)', '2ος όροφος (+3,00)']);
    const y0 = await s.trexe(KATO_Y);
    assert.ok(Math.abs(y0 - 0.02) < 1e-3, `ισόγειο: ${y0}`);
    assert.equal(await s.trexe(`return document.querySelector('#kinAnelk').hidden;`), false);
    await s.anoixeErgaleio('#kinAnelk');   // οι κινήσεις είναι στο εργαλείο «Κίνηση» της γραμμής
    assert.deepEqual(await s.trexe(ORATA), ['Όροφος κάτω', 'Στάση ανελκυστήρα', 'Όροφος πάνω'], 'τα κουμπιά φαίνονται στη σελίδα');

    // ▲: native κουμπί, εστιάσιμο (WCAG 2.1.1)· καταγραφή κάθε καρέ ως το τέλος της κίνησης
    assert.equal(await s.trexe(`const b = document.querySelector('#kinAnelk [data-kinisi="pano"]'); b.focus(); return document.activeElement === b && b.tabIndex >= 0;`), true);
    await s.trexe(`
      document.activeElement.click();
      const kat = async () => { ${KATO_Y} };
      const vima = async () => { __KARE.push(await kat()); if (__ANL.c.kineitai()) requestAnimationFrame(vima); };
      requestAnimationFrame(vima);`);
    await s.perimene(`!__ANL.c.kineitai()`);
    const kare = await s.trexe(`return __KARE;`);
    const y1 = await s.trexe(KATO_Y);
    assert.ok(Math.abs(y1 - 3.02) < 1e-4, `ακριβώς στη στάθμη του 2ου: ${y1}`);
    assert.ok(Math.max(...kare, y1) <= 3.02 + 1e-4, `καμία υπέρβαση: ${Math.max(...kare)}`);
    for (let i = 1; i < kare.length; i++) assert.ok(kare[i] >= kare[i - 1] - 1e-4, `μονότονη άνοδος (καρέ ${i})`);
    assert.equal(await s.trexe(`return document.querySelector('#kinAnelk output').textContent;`), '2ος όροφος');
    assert.equal(await s.trexe(`return document.querySelector('#kinAnelk [data-kinisi="pano"]').disabled;`), true);

    // επιλογή στάσης από το <select>: ομαλά πίσω στο ισόγειο
    await s.trexe(`const sel = document.querySelector('#kinAnelk select'); sel.value = '0'; sel.dispatchEvent(new Event('change'));`);
    await s.perimene(`!__ANL.c.kineitai()`);
    const y2 = await s.trexe(KATO_Y);
    assert.ok(Math.abs(y2 - 0.02) < 1e-4, `πίσω στο ισόγειο: ${y2}`);
  } finally { await s.kleise(); }
});

test('ΚΙΝ-03γ (εισιτήριο 724): χωρίς θάλαμο στο IFC η σελίδα δεν δείχνει κουμπί ανελκυστήρα', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && window.__ANL && document.querySelector('#v3msg').hidden && __v3.eswteriko?.FL?.get('1')?.meshes?.length`);
    assert.equal(await s.trexe(`return __ANL.c.plithos() + __ANL.c.choris().length;`), 0);
    assert.equal(await s.trexe(`return document.querySelector('#kinAnelk').hidden;`), true);
    assert.deepEqual(await s.trexe(ORATA), []);
  } finally { await s.kleise(); }
});

test('ΚΙΝ-03γ (εισιτήριο 724): θάλαμος χωρίς άρθρωση ⇒ φαίνεται μόνο το «Χωρίς πηγή (1)», κανένα ▲ / ▼ / επιλογή', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ anelkystiras: 'choris-arth' }), query: '?provoli=3d', allagi });
  try {
    await s.perimene(`window.__v3 && window.__ANL && document.querySelector('#v3msg').hidden && __v3.eswteriko?.FL?.get('1')?.meshes?.length`);
    await s.perimene(`!document.querySelector('#kinAnelk').hidden`);
    assert.equal(await s.trexe(`return __ANL.c.plithos();`), 0, 'κανένας θάλαμος που κινείται');
    await s.anoixeErgaleio('#kinAnelk');
    assert.deepEqual(await s.trexe(ORATA), [], 'κανένα κουμπί ή επιλογή που δεν κάνει τίποτα');
    assert.deepEqual(await s.trexe(`return ['[data-kinisi="kato"]', '[data-kinisi="pano"]', 'select', 'output'].map(q => document.querySelector('#kinAnelk ' + q).hidden);`),
      [true, true, true, true]);
    assert.equal(await s.trexe(`const d = document.querySelector('#kinAnelk details'); return !d.hidden && d.getClientRects().length > 0 ? d.querySelector('summary').textContent : null;`),
      'Χωρίς πηγή (1)');
  } finally { await s.kleise(); }
});
