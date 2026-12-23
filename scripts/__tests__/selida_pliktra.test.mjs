// ΣΥΓ-04 (#356) στην ΑΛΗΘΙΝΗ σελίδα, σε Chromium, με ψεύτικα δεδομένα: πλήκτρα του 3D με πραγματικά γεγονότα πληκτρολογίου
// (CDP) — H / I / Shift+H / Z / Esc / «?» μόνο όσο το 3D έχει την εστίαση, και τα κουμπιά «Εστίαση» / «?» για την αφή.
// Τη λογική χωρίς browser την ελέγχει το v3_pliktra.test.mjs.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeDentro, anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const PLIKTRA = { h: ['KeyH', 72], i: ['KeyI', 73], z: ['KeyZ', 90], Escape: ['Escape', 27], '?': ['Slash', 191] };
const LISTA = '[role=dialog][aria-label="Πλήκτρα του 3D"]';

test('πλήκτρα του 3D: H / I / Shift+H / Z / Esc / «?» μόνο με την εστίαση στο 3D · κουμπιά «Εστίαση» και «?»', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const kanena = ms => new Promise(r => setTimeout(r, ms));
  const pata = async (key, { shift = false } = {}) => {
    const [code, vk] = PLIKTRA[key], k = shift && key.length === 1 && key !== '?' ? key.toUpperCase() : key;
    for (const type of ['rawKeyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: vk, modifiers: shift ? 8 : 0 });
    await kanena(50);
  };
  const estiase3d = () => s.trexe(`document.querySelector('#v3').focus(); return document.activeElement.id;`);
  const epilexe = () => s.trexe(`const o = __v3.oratoiOrofoi()[0]; await __v3.epilogi.stoixeio(o, 1); return !!__v3.epilogi.trexousa();`);
  const kat = () => s.trexe(`const k = __v3.oratotita.katastasi(); return { kryfa: __v3.epilogi.kryfa(), mono: !!k.mono, epilogi: !!__v3.epilogi.trexousa() };`);
  try {
    await s.perimene(FORTOSE);
    assert.equal(await estiase3d(), 'v3');

    // H = κρύψε την επιλογή · Shift+H = δείξε όλα
    assert.equal(await epilexe(), true);
    await pata('h');
    assert.ok((await kat()).kryfa > 0, 'H: κρύφτηκε');
    await pata('h', { shift: true });
    assert.equal((await kat()).kryfa, 0, 'Shift+H: όλα ορατά');

    // I = μόνο αυτό (απομόνωση) · Shift+H = τέλος απομόνωσης
    await epilexe(); await estiase3d();
    await pata('i');
    assert.equal((await kat()).mono, true, 'I: απομόνωση');
    await pata('h', { shift: true });
    assert.equal((await kat()).mono, false, 'Shift+H: τέλος απομόνωσης');

    // Esc = καμία επιλογή
    await epilexe(); await estiase3d();
    await pata('Escape');
    await s.perimene('!__v3.epilogi.trexousa()', 'Esc: καμία επιλογή');

    // Z = «Ζουμ παράθυρο» (ίδιο με το κουμπί), Esc = ακύρωση του εργαλείου ΧΩΡΙΣ να σβήσει την επιλογή
    const zoom = () => s.trexe(`return document.querySelector('.v3-grammi-epilogis [aria-label="Ζουμ παράθυρο"]').getAttribute('aria-pressed');`);
    assert.equal(await s.trexe(`return document.querySelector('.v3-grammi-epilogis [aria-label="Ζουμ παράθυρο"]').getAttribute('aria-keyshortcuts');`), 'Z');
    await epilexe(); await estiase3d();
    await pata('z');
    assert.equal(await zoom(), 'true', 'Z: εργαλείο ζουμ');
    await pata('Escape');
    await kanena(100);
    assert.equal(await zoom(), 'false', 'Esc: ακύρωση ζουμ');
    assert.equal((await kat()).epilogi, true, 'το Esc το πήρε το ζουμ: η επιλογή μένει');

    // εκτός 3D (πεδίο αναζήτησης του δέντρου ή η σελίδα): τα πλήκτρα μένουν της σελίδας
    await anoixeDentro(s);   // το πεδίο αναζήτησης ζει στην καρτέλα «Δέντρο» του πλαϊνού πάνελ
    assert.equal(await s.trexe(`const i = document.querySelector('.v3-dentro-anaz input'); i.focus(); return document.activeElement === i;`), true, 'εστίαση στο πεδίο αναζήτησης');
    await pata('h');
    assert.equal((await kat()).kryfa, 0, 'H σε πεδίο / εκτός 3D: τίποτα');
    await s.trexe(`document.activeElement.blur();`);
    await pata('h');
    assert.equal((await kat()).kryfa, 0, 'H χωρίς εστίαση στο 3D: τίποτα');

    // «?» = λίστα πλήκτρων· Esc την κλείνει πρώτα και η εστίαση γυρίζει στο 3D (η επιλογή μένει)
    await estiase3d();
    await pata('?', { shift: true });
    assert.equal(await s.trexe(`const d = document.querySelector('${LISTA}'); return !!d && !d.hidden && d.contains(document.activeElement);`), true, '«?»: η λίστα ανοιχτή, με την εστίαση');
    assert.ok(await s.trexe(`return document.querySelectorAll('${LISTA} kbd').length;`) >= 8);
    await pata('Escape');
    assert.deepEqual(await s.trexe(`return [document.querySelector('${LISTA}').hidden, document.activeElement.id];`), [true, 'v3']);
    await kanena(50);
    assert.equal((await kat()).epilogi, true, 'το Esc έκλεισε τη λίστα, όχι την επιλογή');

    // κουμπιά για την αφή: «?» και «Εστίαση» (ίδια εντολή με το F)
    await s.trexe(`document.querySelector('.v3-grammi-epilogis [aria-label="Πλήκτρα του 3D"]').click();`);
    assert.equal(await s.trexe(`return !document.querySelector('${LISTA}').hidden;`), true, 'κουμπί «?»');
    await s.trexe(`document.querySelector('${LISTA} button').click();`);
    assert.equal(await s.trexe(`return document.querySelector('${LISTA}').hidden;`), true, '«Κλείσιμο»');
    const kamera = () => s.trexe(`return JSON.stringify(__v3.kamera.katastasi());`);
    await s.trexe(`__v3.epilogi.katharise(); __v3.kamera.orise({ thesi: [60, 40, 60], stoxos: [0, 0, 0] }, false);`);
    const prin = await kamera();
    // ΕΙΚ-02 (#530): η σελίδα έχει δικό της «Εστίαση» (#v3fit) ⇒ η γραμμή επιλογής δεν βάζει δεύτερο (ένα κουμπί ανά εντολή)
    assert.equal(await s.trexe(`return document.querySelectorAll('.v3-grammi-epilogis [aria-keyshortcuts="F"]').length;`), 0, 'καμία διπλή «Εστίαση»');
    await s.trexe(`document.querySelector('#v3fit').click();`);
    await kanena(1500);
    assert.notEqual(await kamera(), prin, '«Εστίαση» χωρίς επιλογή: στα ορατά');
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver/.test(k)), []);
  } finally { await s.kleise(); }
});
