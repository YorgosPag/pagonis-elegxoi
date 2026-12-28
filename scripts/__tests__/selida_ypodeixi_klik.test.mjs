// ΣΧΕΔ-ΕΝΙΑΙΟ-32 (ADR-0017): στην ΑΛΗΘΙΝΗ σελίδα ελέγχων, η υπόδειξη ενός κουμπιού φεύγει με το κλικ του ποντικιού και δεν ξανανοίγει
// πάνω στο μενού του. Με νέο πέρασμα και με Tab εμφανίζεται κανονικά.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FAINETAI = `!document.querySelector('#v3-tip').hidden`;
const pauli = ms => new Promise(r => setTimeout(r, ms));

test('υπόδειξη: φεύγει με το κλικ και μένει κλειστή· ξανά με νέο πέρασμα και με Tab', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', platos: 1366, ypsos: 768 });
  const pontiki = (type, x, y, o = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...o });
  try {
    await s.perimene(`document.body.classList.contains('prov-3d') && document.documentElement.classList.contains('k5') && document.querySelector('#v3msg').hidden && document.querySelector('#v3emfk[data-entoli]') && document.querySelector('#v3-tip')`);
    await s.stathero('#v3emfk');   // το #v3msg είναι κρυφό και πριν αρχίσει το 3D· το κουμπί μετριέται στην τελική του θέση
    const p = await s.trexe(`const r = document.querySelector('#v3emfk').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
    await pontiki('mouseMoved', 5, 760);
    await pontiki('mouseMoved', p.x, p.y);
    await s.perimene(FAINETAI, 'πέρασμα: η υπόδειξη εμφανίζεται');

    for (const type of ['mousePressed', 'mouseReleased']) await pontiki(type, p.x, p.y, { button: 'left', clickCount: 1 });
    await pontiki('mouseMoved', p.x + 6, p.y);   // μικρή κίνηση μέσα στο ίδιο κουμπί (από το εικονίδιο στο περιθώριο)
    await pauli(900);
    assert.equal(await s.trexe(`return ${FAINETAI};`), false, 'μετά το κλικ δεν ξανανοίγει');
    assert.equal(await s.trexe(`return document.activeElement.id;`), 'v3emfk', 'η εστίαση μένει στο κουμπί');

    await pontiki('mouseMoved', 5, 760);
    await pauli(300);
    await pontiki('mouseMoved', p.x, p.y);
    await s.perimene(FAINETAI, 'νέο πέρασμα: ξανά η υπόδειξη');

    await pontiki('mouseMoved', 5, 760);
    await s.perimene(`!(${FAINETAI})`);
    const tab = async () => { for (const type of ['rawKeyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); };
    const seKoumpi = () => s.trexe(`return document.activeElement.id !== 'v3emfk' && document.activeElement.matches('[data-entoli]');`);
    for (let i = 0; i < 12 && !await seKoumpi(); i++) await tab();   // το ανοιχτό μενού έχει δικές του στάσεις
    assert.ok(await seKoumpi(), 'το Tab έφτασε σε κουμπί με υπόδειξη');
    await s.perimene(FAINETAI, 'Tab: η υπόδειξη εμφανίζεται');
  } finally { await s.kleise(); }
});
