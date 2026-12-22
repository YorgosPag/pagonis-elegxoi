// 3D-ΔΕΝΤΡΟ-02 (#80), επέκταση, στην αληθινή σελίδα σε Chromium: πέρασμα του ποντικιού και στις δύο πλευρές
// (3D → γραμμή δέντρου χωρίς κύλιση, γραμμή δέντρου → στοιχείο 3D), Esc στο δέντρο καθαρίζει την επιλογή,
// διπλό κλικ σε γραμμή εστιάζει την κάμερα.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium, anoixeDentro } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const yp = ms => new Promise(r => setTimeout(r, ms));
const PERASMA = 2;   // ylika.KANALI.perasma

test('δέντρο ↔ 3D: πέρασμα και στις δύο πλευρές · Esc καθαρίζει · διπλό κλικ εστιάζει', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const fotismena = () => s.trexe(`const r = __v3.eswteriko.FL.get('1'); return r.feats.map((f, i) => r.kat.get(i, ${PERASMA}) ? f.n : null).filter(Boolean).join();`);
  const tonismenes = () => s.trexe(`return [...document.querySelectorAll('.v3-dentro-perasma')].map(g => g.dataset.k).join();`);
  const pontiki = (x, y) => s.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  const esc = () => s.cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    .then(() => s.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }));
  try {
    await s.perimene(FORTOSE);
    if (await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;')) await s.klik('#v3cuts [data-c=h]');
    const kolona = await s.trexe(`return __v3.stoixeia('1').findIndex(f => f.n === 'ΚΟΛΩΝΑ_1_1');`);
    const toixos = await s.trexe(`return __v3.stoixeia('1').findIndex(f => f.n === 'ΤΟΙΧΟΣ_1_2');`);
    assert.ok(kolona >= 0 && toixos >= 0);

    // ανοιχτό δέντρο με ανοιγμένους γονείς: επιλογή από «έξω» και μετά καθαρισμός
    await anoixeDentro(s);
    await s.perimene(`document.querySelectorAll('.v3-dentro-orofos').length >= 1`);
    await s.trexe(`await __v3.epilogi.stoixeio('1', ${kolona}, 'katopsi'); await __v3.epilogi.stoixeio('1', ${toixos}, 'katopsi');`);
    await s.perimene(`document.querySelector('[data-k="1#${kolona}"]') && document.querySelector('[data-k="1#${toixos}"]')`);
    await s.trexe('__v3.epilogi.katharise();');

    // 3D → δέντρο: η κολώνα κάτω από τον δείκτη τονίζει τη γραμμή της, χωρίς να κυλήσει ούτε η σελίδα ούτε το δέντρο
    await s.trexe(`__v3.kamera.orise({ provoli: 'prooptiki', thesi: [4, 1.5, -5], stoxos: [-4.7, 1.5, -5] }, false);`);
    await yp(400);
    const [x, y] = await s.trexe(`const e = document.querySelector('#v3'); e.scrollIntoView({block: 'center'}); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`);
    const kyliseis = () => s.trexe(`return [scrollX, scrollY, ...[...document.querySelectorAll('#v3tcard, #v3tcard *')].filter(e => e.scrollHeight > e.clientHeight).map(e => e.scrollTop)].join();`);
    const prin = await kyliseis();
    await pontiki(x, y); await yp(250);
    assert.equal(await fotismena(), 'ΚΟΛΩΝΑ_1_1');
    assert.equal(await tonismenes(), `1#${kolona}`, 'τονίζεται η γραμμή του στοιχείου κάτω από τον δείκτη');
    assert.equal(await s.trexe(`return document.querySelector('[data-k="1#${kolona}"]').hasAttribute('aria-current');`), false, 'το πέρασμα δεν επιλέγει');
    assert.equal(await kyliseis(), prin, 'καμία κύλιση στο πέρασμα');
    await pontiki(5, 5); await yp(250);
    assert.deepEqual([await fotismena(), await tonismenes()], ['', ''], 'έξω από το 3D σβήνουν και τα δύο');

    // δέντρο → 3D: ποντίκι πάνω στη γραμμή του τοίχου φωτίζει τον τοίχο· έξω από τη λίστα σβήνει
    await anoixeDentro(s);   // ΚΑΤ-ΕΡΓ-01: η επιλογή από την κάτοψη γύρισε το πάνελ στις «Ιδιότητες»
    const [gx, gy] = await s.trexe(`const g = document.querySelector('[data-k="1#${toixos}"]'); g.scrollIntoView({block: 'center'}); const b = g.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`);
    await pontiki(gx, gy); await yp(100);
    assert.equal(await fotismena(), 'ΤΟΙΧΟΣ_1_2');
    assert.equal(await s.trexe('return __v3.epilogi.trexousa();'), null, 'το πέρασμα στο δέντρο δεν επιλέγει');
    await pontiki(5, 5); await yp(100);
    assert.equal(await fotismena(), '');

    // διπλό κλικ σε γραμμή: επιλογή και εστίαση κάμερας (η θέση της κάμερας αλλάζει)
    // πρώτα ένα κλικ: η επιλογή γεμίζει την κάρτα του στοιχείου και η γραμμή μπορεί να μετακινηθεί· μετά διπλό κλικ στη νέα θέση
    await s.klik(`[data-k="1#${toixos}"] .v3-dentro-keim`); await yp(300);
    const [dx, dy] = await s.trexe(`const g = document.querySelector('[data-k="1#${toixos}"]'); g.scrollIntoView({block: 'center'}); const b = g.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`);
    const kamera = () => s.trexe('return JSON.stringify(__v3.kamera.katastasi());');
    const k0 = await kamera();
    for (const clickCount of [1, 2]) {
      await s.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: dx, y: dy, button: 'left', buttons: 1, clickCount });
      await s.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: dx, y: dy, button: 'left', clickCount });
    }
    // η ομαλή μετάβαση προχωρά με τα καρέ του 3D, που σχεδιάζεται μόνο όταν φαίνεται: πίσω στον καμβά, χωρίς να φύγει η εστίαση
    await s.trexe(`document.querySelector('#v3').scrollIntoView({block: 'center'});`);
    await yp(1500);
    assert.equal(await s.trexe('return __v3.epilogi.trexousa()?.stoixeio.n;'), 'ΤΟΙΧΟΣ_1_2');
    assert.notEqual(await kamera(), k0, 'το διπλό κλικ εστίασε την κάμερα');

    // Esc με την εστίαση στο δέντρο: καθαρίζει την επιλογή· χωρίς επιλογή το Esc μένει της σελίδας
    assert.equal(await s.trexe(`return document.activeElement?.dataset.k;`), `1#${toixos}`);
    await s.trexe(`window.__escSelidas = 0; document.addEventListener('keydown', e => { if (e.key === 'Escape') __escSelidas++; });`);
    await esc(); await yp(100);
    assert.equal(await s.trexe('return __v3.epilogi.trexousa();'), null, 'Esc καθάρισε την επιλογή');
    assert.equal(await s.trexe('return document.querySelectorAll(".v3-dentro-lista [aria-current]").length;'), 0);
    assert.equal(await s.trexe('return __escSelidas;'), 0, 'το Esc που καθάρισε δεν έφτασε στη σελίδα');
    await esc(); await yp(100);
    assert.equal(await s.trexe('return __escSelidas;'), 1, 'χωρίς επιλογή το Esc περνά στη σελίδα');
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
