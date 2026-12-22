// ΕΠΙΛ-01 (#87) / 3D-ΔΕΝΤΡΟ-02 (#80), στην αληθινή σελίδα σε Chromium: Shift + κλικ στο δέντρο = εύρος γραμμών από την
// άγκυρα (Explorer / Navisworks / WAI-ARIA multi-select tree), Ctrl + Shift + κλικ = προσθήκη εύρους, Shift + ↑ / ↓ = εύρος από το πληκτρολόγιο.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium, anoixeDentro } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const ETOIMO = `window.__v3 && document.querySelector('#v3msg').hidden && document.querySelector('#v3name').textContent`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const O2 = '.v3-dentro-orofos[data-orofos="2"]', EP = ly => `${O2} + [role=group] [data-ly="${ly}"]`, GR = `${O2} + [role=group] [data-k]`;
const SHIFT = 8, CTRL = 2;

test('δέντρο: Shift + κλικ = εύρος · Ctrl + Shift + κλικ = προσθήκη · Shift + ↑ / ↓ · χωρίς επιλογή κειμένου', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const kentro = e => s.trexe(`const e = document.querySelector(${JSON.stringify(e)}); e.scrollIntoView({block: 'center'}); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`);
  const pontiki = (type, [x, y], extra = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const klikMe = async (e, modifiers) => {
    const p = await kentro(e);
    await pontiki('mouseMoved', p);
    await pontiki('mousePressed', p, { button: 'left', buttons: 1, clickCount: 1, modifiers });
    await pontiki('mouseReleased', p, { button: 'left', clickCount: 1, modifiers });
  };
  const grammi = k => `${GR.replace('[data-k]', `[data-k="${k}"]`)}`;
  const epilegmena = () => s.trexe(`return __v3.epilogi.epilegmena().map(k => k.orofos + '#' + k.id);`);
  const simadia = () => s.trexe(`return [...document.querySelectorAll(${JSON.stringify(GR)})].filter(g => g.getAttribute('aria-selected') === 'true').map(g => g.dataset.k);`);
  try {
    await s.perimene(ETOIMO);
    await s.klik('#floors [data-f="2"]');
    await s.perimene(`${ETOIMO} === '2ος όροφος'`);
    await anoixeDentro(s);
    await s.perimene(`document.querySelector(${JSON.stringify(O2)})`);
    await s.klik(O2);
    // δύο επίπεδα ανοιχτά: το εύρος περνά από το ένα στο άλλο, με τη σειρά που φαίνονται οι γραμμές
    for (const ly of ['ΚΟΥΦΩΜΑΤΑ', 'ΦΕΡΩΝ']) {
      await s.perimene(`document.querySelector(${JSON.stringify(EP(ly))})`);
      await s.klik(EP(ly));
      await s.perimene(`document.querySelector(${JSON.stringify(EP(ly))}).getAttribute('aria-expanded') === 'true'`);
    }
    const kl = await s.trexe(`return [...document.querySelectorAll(${JSON.stringify(GR)})].filter(g => !g.closest('[role=group][hidden]')).map(g => g.dataset.k);`);
    assert.ok(kl.length >= 3, `χρειάζονται τουλάχιστον 3 ορατές γραμμές στοιχείων: ${kl}`);
    const [a, b, c] = [kl[0], kl[1], kl.at(-1)];

    // άγκυρα = σκέτο κλικ· Shift + κλικ στην τελευταία ⇒ όλες, με την τελευταία τρέχουσα
    await s.klik(grammi(a));
    await s.perimene(`__v3.epilogi.epilegmena().length === 1`);
    await klikMe(grammi(c), SHIFT);
    await s.perimene(`__v3.epilogi.epilegmena().length === ${kl.length}`);
    const ep = await epilegmena();
    assert.equal(ep[0], c, 'το Shift + κλικ γίνεται το τρέχον');
    assert.deepEqual([...ep].sort(), [...kl].sort());
    assert.deepEqual((await simadia()).sort(), [...kl].sort(), 'aria-selected σε όλες τις γραμμές του εύρους');
    assert.equal(await s.trexe(`return document.querySelector('.v3-dentro-lista [aria-current=true]')?.dataset.k;`), c);
    assert.equal(await s.trexe(`return String(getSelection());`), '', 'καμία επιλογή κειμένου από το Shift + κλικ');

    // ίδια άγκυρα: Shift + κλικ στη δεύτερη ⇒ μόνο οι δύο πρώτες (το εύρος αντικαθιστά, δεν προσθέτει)
    await klikMe(grammi(b), SHIFT);
    await s.perimene(`__v3.epilogi.epilegmena().length === 2`);
    assert.deepEqual((await epilegmena()).sort(), [a, b].sort());

    // Shift + ↓ από τη δεύτερη ⇒ το εύρος μεγαλώνει κατά μία, η εστίαση στη νέα γραμμή. 3D-ΟΜΑΔΕΣ-01 (#45): ΦΕΡΩΝ πριν από
    // ΚΟΥΦΩΜΑΤΑ, οπότε ανάμεσα στη δεύτερη και την τρίτη γραμμή στοιχείου υπάρχει η κεφαλίδα του επιπέδου: δύο βήματα, και το εύρος την περνά
    const shiftKato = async () => { for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40, modifiers: SHIFT }); };
    await shiftKato();
    assert.equal(await s.trexe(`return document.activeElement?.dataset.ly;`), 'ΚΟΥΦΩΜΑΤΑ', 'η κεφαλίδα του επόμενου επιπέδου');
    await shiftKato();
    await s.perimene(`__v3.epilogi.epilegmena().length === 3`);
    assert.deepEqual((await epilegmena()).sort(), kl.slice(0, 3).sort());
    assert.equal(await s.trexe(`return document.activeElement?.dataset.k;`), kl[2]);

    // νέα άγκυρα με σκέτο κλικ στην τελευταία· Ctrl + Shift + κλικ στην πρώτη ⇒ προστίθεται το εύρος (εδώ: όλες)
    await s.klik(grammi(c));
    await s.perimene(`__v3.epilogi.epilegmena().length === 1`);
    await klikMe(grammi(b), SHIFT | CTRL);
    await s.perimene(`__v3.epilogi.epilegmena().length === ${kl.length - 1}`);
    assert.ok(!(await epilegmena()).includes(a), 'από τη δεύτερη ως την τελευταία');

    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
