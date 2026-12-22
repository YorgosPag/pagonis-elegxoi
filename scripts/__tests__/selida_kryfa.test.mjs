// 3D-ΟΡΑΤ-01 (#82): κρυμμένο επιλεγμένο και ένδειξη κρυμμένων πάνω στο 3D, στην ΑΛΗΘΙΝΗ σελίδα (Chromium, ψεύτικα δεδομένα).
// Ο κώδικας είναι του viewer (public/v3), όχι της σελίδας: ίδιος σε κάθε σελίδα με 3D.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium, anoixeDentro } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const ETOIMO = `document.querySelector('#v3msg').hidden && document.querySelector('#v3name').textContent`;

test('κρυμμένα: ένδειξη με πλήθος και «Δείξε όλα» · κρυμμένο επιλεγμένο φεύγει από την επιλογή, «Δείξε το» · γκρίζο στο δέντρο', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const endeixi = () => s.trexe(`const k = document.querySelector('.v3-kryfa'); return k && { orato: !k.hidden, keimeno: k.textContent, perigramma: document.querySelector('#v3').style.outlineStyle };`);
  const koumpi = txt => s.trexe(`[...document.querySelectorAll('.v3-kryfa button')].find(b => b.textContent === ${JSON.stringify(txt)} && b.offsetParent).click();`);
  try {
    await s.perimene(ETOIMO);
    await s.perimene(`window.__v3 && __v3.stoixeia('1')?.length > 1`);
    assert.deepEqual(await endeixi(), { orato: false, keimeno: 'Δείξε όλα' + 'Το επιλεγμένο στοιχείο κρύφτηκε Δείξε το', perigramma: '' }, 'χωρίς κρυμμένα: καμία ένδειξη');

    // κρύψιμο του επιλεγμένου → η επιλογή καθαρίζει, η ένδειξη το λέει
    await s.trexe(`window.__ep = []; __v3.on('epilogi', e => __ep.push(e)); await __v3.epilogi.stoixeio('1', 0);`);
    assert.ok(await s.trexe('return !!__v3.epilogi.trexousa();'));
    await s.trexe('__v3.epilogi.krypse();');
    assert.equal(await s.trexe('return __v3.epilogi.trexousa();'), null, 'όχι επιλεγμένο κάτι που δεν φαίνεται');
    assert.equal(await s.trexe('return __ep.at(-1);'), null, 'η σελίδα (κάρτα, δέντρο) μαθαίνει ότι καθάρισε');
    assert.deepEqual(await s.trexe('return __v3.epilogi.kryfike();'), { orofos: '1', id: 0 });
    let e = await endeixi();
    assert.ok(e.orato && e.perigramma === 'solid', 'περίγραμμα του καμβά');
    assert.match(e.keimeno, /Κρυμμένα: 1 στοιχείο/);
    assert.match(e.keimeno, /Το επιλεγμένο στοιχείο κρύφτηκε/);

    // «Δείξε το» → ξανά ορατό και επιλεγμένο, καμία ένδειξη
    await koumpi('Δείξε το');
    assert.equal(await s.trexe('return __v3.epilogi.kryfa();'), 0);
    assert.deepEqual(await s.trexe('const t = __v3.epilogi.trexousa(); return t && [t.orofos, t.id];'), ['1', 0]);
    assert.equal((await endeixi()).orato, false);

    // κρύψιμο επιπέδου από το «δέντρο» (κόμβος όροφος → επίπεδο): πλήθος, «Δείξε όλα», γκρίζο στο δέντρο
    const ly = await s.trexe(`return __v3.stoixeia('1')[0].ly;`);
    await s.trexe(`__v3.oratotita.vale({ orofos: '1', ly: ${JSON.stringify(ly)} }, false);`);
    const n = await s.trexe('return __v3.epilogi.kryfa();');
    assert.ok(n >= 1);
    e = await endeixi();
    assert.match(e.keimeno, new RegExp(`Κρυμμένα: ${n} στοιχεί`));
    assert.equal(await s.trexe('return __v3.epilogi.trexousa();'), null, 'και από το δέντρο: το κρυμμένο επιλεγμένο φεύγει');
    await anoixeDentro(s);
    await s.perimene(`document.querySelectorAll('.v3-dentro-orofos').length >= 1`);
    await s.klik('.v3-dentro-orofos[data-orofos="1"]');
    const gkri = await s.trexe(`const g = document.querySelector('.v3-dentro-orofos[data-orofos="1"] + [role=group] [data-ly="${ly}"]'); return g && [g.getAttribute('aria-checked'), g.querySelector('.v3-dentro-keim').style.opacity, g.querySelector('.v3-dentro-mati').style.opacity];`);
    assert.deepEqual(gkri, ['false', '0.45', ''], 'το κρυμμένο γκρίζο, όχι το κουτάκι');
    await koumpi('Δείξε όλα');
    assert.equal(await s.trexe('return __v3.epilogi.kryfa();'), 0);
    assert.deepEqual(await endeixi(), { orato: false, keimeno: 'Δείξε όλα' + 'Το επιλεγμένο στοιχείο κρύφτηκε Δείξε το', perigramma: '' });
  } finally { await s.kleise(); }
});
