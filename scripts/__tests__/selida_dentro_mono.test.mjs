// 3D-ΔΕΝΤΡΟ-01 (#45), στην αληθινή σελίδα σε Chromium: «Μόνο αυτό» ανά κόμβο του δέντρου (κουμπί, Alt + κλικ στο κουτάκι,
// πλήκτρο M), «Όλα» / «Κανένα» στην κορυφή, ίδια κατάσταση με την όψη BCF· κουμπί ορατό στο πέρασμα και πάντα στην αφή (≥ 44 px).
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
const O1 = '.v3-dentro-orofos[data-orofos="1"]', O2 = '.v3-dentro-orofos[data-orofos="2"]';
const FER = `${O2} + [role=group] [data-ly="ΦΕΡΩΝ"]`, KOUF = `${O2} + [role=group] [data-ly="ΚΟΥΦΩΜΑΤΑ"]`, KOL = '[data-k="2#0"]', TOIX = '[data-k="2#1"]';

test('δέντρο: «Μόνο αυτό» (κουμπί · Alt + κλικ · M) · «Όλα» / «Κανένα» · στην όψη · στόχος αφής', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const tsek = (...ee) => s.trexe(`return ${JSON.stringify(ee)}.map(e => document.querySelector(e).getAttribute('aria-checked'));`);
  const kentro = e => s.trexe(`const e = document.querySelector(${JSON.stringify(e)}); e.scrollIntoView({block: 'center'}); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`);
  const orato = e => s.trexe(`return getComputedStyle(document.querySelector(${JSON.stringify(e)})).visibility;`);
  const pontiki = (type, [x, y], extra = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const altKlik = async e => {
    const p = await kentro(e);
    await pontiki('mouseMoved', p);
    await pontiki('mousePressed', p, { button: 'left', buttons: 1, clickCount: 1, modifiers: 1 });
    await pontiki('mouseReleased', p, { button: 'left', clickCount: 1, modifiers: 1 });
  };
  const monoKoumpi = async e => { await pontiki('mouseMoved', await kentro(e)); await s.klik(`${e} > .v3-dentro-mono`); };
  try {
    await s.perimene(ETOIMO);
    await s.klik('#floors [data-f="2"]');
    await s.perimene(`${ETOIMO} === '2ος όροφος'`);
    await anoixeDentro(s);
    await s.perimene(`document.querySelectorAll('.v3-dentro-orofos').length === 2`);
    await s.klik(O2);
    await s.perimene(`document.querySelector(${JSON.stringify(FER)})`);

    // το κουμπί «Μόνο»: κρυφό, φαίνεται στο πέρασμα της γραμμής του (και μόνο αυτής)
    assert.equal(await orato(`${O1} > .v3-dentro-mono`), 'hidden');
    await pontiki('mouseMoved', await kentro(O2));
    assert.deepEqual([await orato(`${O2} > .v3-dentro-mono`), await orato(`${O1} > .v3-dentro-mono`)], ['visible', 'hidden']);

    // όροφος: 1 κλικ ⇒ μόνο ο 2ος· τα κουτάκια το λένε σωστά· δεν ανοιγοκλείνει, δεν επιλέγει
    await monoKoumpi(O2);
    assert.deepEqual(await tsek(O2, FER, KOUF, O1), ['true', 'true', 'true', 'false']);
    // η εστίαση μένει στη γραμμή, όχι στο κουμπί (aria-hidden)· κάθε γραμμή λέει τη συντόμευση· η ομάδα «Όλα / Κανένα» από το K
    assert.deepEqual(await s.trexe(`const a = document.activeElement; return [a === document.querySelector(${JSON.stringify(O2)}), !!a.closest('[aria-hidden=true]')];`), [true, false]);
    assert.deepEqual(await s.trexe(`return [...new Set([...document.querySelectorAll('#v3tree [role=treeitem]')].map(g => g.getAttribute('aria-keyshortcuts')))];`), ['M']);
    assert.equal(await s.trexe(`return document.querySelector('.v3-dentro-ergaleia').getAttribute('aria-label');`), 'Ορατότητα όλων');
    assert.equal(await s.trexe(`return document.querySelector(${JSON.stringify(O2)}).getAttribute('aria-expanded');`), 'true', 'δεν έκλεισε');
    // η απομόνωση μπαίνει στην αποθηκευμένη όψη (BCF: «όλα κρυφά εκτός από…»)
    // (η BCF κρατά τη μικρότερη λίστα: εδώ «ορατά, εκτός από τον 1ο»)· «Όλα» και μετά επαναφορά της όψης = πάλι μόνο ο 2ος
    const v = await s.trexe(`return __v3.oratotita.katastasi().visibility;`);
    assert.ok(v.exceptions.length > 0);
    await s.klik('.v3-dentro-ergaleia [data-ola="true"]');
    assert.deepEqual(await tsek(O2, O1), ['true', 'true']);
    await s.trexe(`__v3.oratotita.orise(${JSON.stringify(v)});`);
    assert.deepEqual(await tsek(O2, FER, O1), ['true', 'true', 'false']);
    // επαναφορά με «Δείξε όλα» της ένδειξης κρυμμένων (ίδιο σημείο με το «Μόνο αυτό» της επιλογής)
    await s.perimene(`[...document.querySelectorAll('button')].some(b => b.textContent === 'Δείξε όλα' && b.offsetParent)`);
    await s.trexe(`[...document.querySelectorAll('button')].find(b => b.textContent === 'Δείξε όλα' && b.offsetParent).click();`);
    assert.deepEqual(await tsek(O2, O1), ['true', 'true']);

    // Alt + κλικ στο κουτάκι = «Μόνο αυτό» (επίπεδο ορόφου)· σκέτο κλικ = κρύψε / δείξε, όπως πριν
    await altKlik(`${FER} > .v3-dentro-mati`);
    assert.deepEqual(await tsek(FER, KOUF, O2, O1), ['true', 'false', 'mixed', 'false']);
    await s.klik(`${FER} > .v3-dentro-mati`);
    assert.deepEqual(await tsek(FER, O2), ['false', 'false']);

    // «Όλα» / «Κανένα»
    await s.klik('.v3-dentro-ergaleia [data-ola="true"]');
    assert.deepEqual(await tsek(O1, O2, FER, KOUF), ['true', 'true', 'true', 'true']);
    await s.klik('.v3-dentro-ergaleia [data-ola="false"]');
    assert.deepEqual(await tsek(O1, O2, FER, KOUF), ['false', 'false', 'false', 'false']);
    await s.klik('.v3-dentro-ergaleia [data-ola="true"]');

    // πληκτρολόγιο: M στη γραμμή στοιχείου (ελληνικό πληκτρολόγιο: «μ», ίδιο κουμπί KeyM)
    await s.klik(FER);
    await s.perimene(`document.querySelector(${JSON.stringify(KOL)})`);
    await s.trexe(`document.querySelector(${JSON.stringify(KOL)}).focus();`);
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'μ', code: 'KeyM', windowsVirtualKeyCode: 77, ...(type === 'keyDown' ? { text: 'μ' } : {}) });
    assert.deepEqual(await tsek(KOL, TOIX, O1), ['true', 'false', 'false']);
    assert.equal(await s.trexe(`return __v3.oratotita.katastasi().visibility.exceptions.length;`), 1, 'μία εξαίρεση: η κολώνα');
    await s.klik('.v3-dentro-ergaleia [data-ola="true"]');

    // αφή: το κουμπί φαίνεται πάντα, στόχος ≥ 44 px
    await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await s.perimene(`matchMedia('(pointer: coarse)').matches`);
    await pontiki('mouseMoved', [2, 2]);
    assert.equal(await orato(`${O1} > .v3-dentro-mono`), 'visible');
    const m = await s.trexe(`return ['${O1} > .v3-dentro-mono', '.v3-dentro-ergaleia [data-ola="true"]'].map(e => { const b = document.querySelector(e).getBoundingClientRect(); return Math.min(b.width, b.height); });`);
    assert.ok(m.every(x => x >= 44), `στόχοι αφής: ${m}`);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
