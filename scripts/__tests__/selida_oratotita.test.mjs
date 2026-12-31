// 3D-ΠΡΟΒ 1: τα κουτάκια ορατότητας του δέντρου στην ΑΛΗΘΙΝΗ σελίδα, σε Chromium, με ψεύτικα δεδομένα (ποντίκι και πληκτρολόγιο).
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium, klasiko3D, anoixeDentro, iremia3D } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { PROEPILOGI } from '../../public/proepilogi.js';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const ETOIMO = `window.__v3 && document.querySelector('#v3msg').hidden && document.querySelector('#v3name').textContent`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const KODIKOI = { Tab: 9, Enter: 13, ' ': 32, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
const O1 = '.v3-dentro-orofos[data-orofos="1"]', O2 = '.v3-dentro-orofos[data-orofos="2"]';
const FER = `${O2} + [role=group] [data-ly="ΦΕΡΩΝ"]`, KOUF = `${O2} + [role=group] [data-ly="ΚΟΥΦΩΜΑΤΑ"]`, KOL = '[data-k="2#0"]', TOIX = '[data-k="2#1"]';

test('δέντρο: κουτάκι ανά κόμβο (γονέας → παιδιά, «μερικώς»), πληκτρολόγιο, ίδια κατάσταση με τα «Επίπεδα 3D»', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const tsek = e => s.trexe(`return document.querySelector(${JSON.stringify(e)}).getAttribute('aria-checked');`);
  const koumpi = l => s.trexe(`return document.querySelector('#v3layers [data-l3="${l}"]').getAttribute('aria-checked');`);
  const estiasmeno = () => s.trexe(`const a = document.activeElement; return a.querySelector('.v3-dentro-keim')?.textContent ?? a.tagName;`);
  const pliktro = async (...kk) => { for (const key of kk) for (const type of ['rawKeyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: KODIKOI[key] }); };
  const mati = e => s.klik(`${e} > .v3-dentro-mati`);
  /** Μόνο ο canvas (η υπόλοιπη σελίδα αλλάζει με τα κουτάκια). Ο canvas έρχεται πρώτα ολόκληρος στην οθόνη: το
   *  captureBeyondViewport θα άλλαζε το πλάτος της σελίδας (χάνεται η μπάρα κύλισης) την ώρα του στιγμιότυπου. */
  const eikona = async () => {
    await s.trexe(`document.querySelector('#v3').scrollIntoView({ block: 'center', behavior: 'instant' });`);
    await iremia3D(s);
    const { orato, ...clip } = await s.trexe(`const b = document.querySelector('#v3').getBoundingClientRect(); return {x: b.left + scrollX, y: b.top + scrollY, width: b.width, height: b.height, scale: 1, orato: b.top >= 0 && b.bottom <= innerHeight};`);
    assert.ok(orato, 'ο canvas χωρά ολόκληρος στην οθόνη');
    // τα κουμπιά πάνω από τον canvas έξω από τη λήψη: ο browser ξανασχεδιάζει τις γωνίες τους με διαφορά 1/255, ανάλογα με το τι προηγήθηκε
    const fanera = v => s.trexe(`document.querySelector('.v3z').style.visibility = '${v}'; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));`);
    await fanera('hidden');
    try { return (await s.cdp('Page.captureScreenshot', { format: 'png', clip })).data; } finally { await fanera(''); }
  };
  try {
    await s.perimene(ETOIMO);
    await klasiko3D(s);   // V3-ΠΡΟΕΠ-01: Ως εδώ · Επίπεδα · Ορθογραφική, όπως το μετρά το τεστ
    await s.klik('#floors [data-f="2"]');
    await s.perimene(`${ETOIMO} === '2ος όροφος'`);
    await s.klik('#v3cuts [data-c=h]');   // χωρίς τομή
    await s.klik('#v3top'); await iremia3D(s);
    await anoixeDentro(s);
    await s.perimene(`document.querySelectorAll('.v3-dentro-orofos').length === 2`);
    assert.equal(await s.trexe(`return document.querySelector('.v3-dentro-lista').getAttribute('role');`), 'tree');

    // στοιχείο → οι γονείς «μερικώς»· το κουτάκι δεν ανοίγει ούτε επιλέγει
    await s.klik(O2); await s.klik(FER);
    // εικόνες στο ισομετρικό: από ακριβώς πάνω (ορθογραφικά) η ίδια κολώνα του κάτω ορόφου καλύπτει ακριβώς το κενό
    await s.klik('#v3iso'); await iremia3D(s);
    await s.trexe('return __v3.omalaEtoima();');   // 3D-ΑΚΜ-02: η ομαλή σκίαση πριν από την αρχική εικόνα
    const arxiki = await eikona();
    await mati(KOL);
    assert.deepEqual([await tsek(KOL), await tsek(TOIX), await tsek(FER), await tsek(O2), await tsek(O1)], ['false', 'true', 'mixed', 'mixed', 'true']);
    assert.equal(await koumpi('ΦΕΡΩΝ'), 'mixed');
    assert.match(await s.trexe(`return document.querySelector('#info').textContent;`), /^Επιλογή/, 'το κουτάκι δεν επιλέγει');
    const xorisKolona = await eikona();
    assert.notEqual(xorisKolona, arxiki, 'η κολώνα έφυγε από την εικόνα');
    await s.klik('#v3top'); await iremia3D(s);
    await s.klik('#v3');
    assert.equal(await s.trexe(`return document.querySelector('#info .kod').textContent;`), 'K1.1', 'το κλικ περνά στην κολώνα του κάτω ορόφου');

    // «μερικώς» → πρώτα όλα ορατά, μετά όλα κρυφά· ο γονέας περνά στα παιδιά, και σε όσα δεν έχουν ανοίξει
    await mati(O2);
    assert.deepEqual([await tsek(O2), await tsek(FER), await tsek(KOL)], ['true', 'true', 'true']);
    await mati(O2);
    assert.deepEqual([await tsek(O2), await tsek(FER), await tsek(KOL), await tsek(KOUF), await tsek(O1)], ['false', 'false', 'false', 'false', 'true']);
    await s.klik(KOUF);
    assert.equal(await s.trexe(`return document.querySelectorAll('.v3-dentro-lista [tabindex="0"]').length;`), 1, 'και με νέες γραμμές, ένας σταθμός Tab');
    assert.equal(await tsek('[data-k="2#2"]'), 'false', 'στοιχείο που φτιάχτηκε στο δέντρο μετά την απόκρυψη');
    await mati(O2);
    await s.klik(O1); await s.klik(O1);   // καμία αλλαγή ορατότητας από το άνοιγμα
    await s.trexe(`document.activeElement.blur();`);

    // «Επίπεδα 3D» ↔ δέντρο: ίδια κατάσταση και προς τις δύο μεριές
    await s.klik('#v3layers [data-l3="ΦΕΡΩΝ"]');
    assert.deepEqual([await koumpi('ΦΕΡΩΝ'), await tsek(FER), await tsek(KOL), await tsek(O2), await tsek(O1)], ['false', 'false', 'false', 'mixed', 'mixed']);
    await mati(FER);
    assert.deepEqual([await koumpi('ΦΕΡΩΝ'), await tsek(O2)], ['mixed', 'true']);
    await s.klik('#v3layers [data-l3="ΦΕΡΩΝ"]');
    assert.deepEqual([await koumpi('ΦΕΡΩΝ'), await tsek(O1)], ['true', 'true']);


    // πληκτρολόγιο: ένας σταθμός Tab, βέλη, Space = ορατότητα, Enter = επιλογή· τίποτα δεν φτάνει στη σελίδα
    await s.klik('.v3-dentro-anaz input');
    await pliktro('Tab', 'Tab', 'Tab', 'Home');   // αναζήτηση → «Όλα» → «Κανένα» (3D-ΔΕΝΤΡΟ-01) → δέντρο
    assert.match(await estiasmeno(), /^1ος όροφος/);
    // χώρος κάτω από τη σελίδα: το κρύψιμο του επιλεγμένου αδειάζει την κάρτα του στοιχείου (3D-ΟΡΑΤ-01) και η σελίδα κονταίνει·
    // χωρίς αυτόν, ο browser θα μίκραινε το scrollY μόνος του. Μετρά μόνο αν το κύλισαν τα πλήκτρα.
    const y = await s.trexe("document.body.style.paddingBottom = '4000px'; document.documentElement.style.overflowAnchor = 'none'; return scrollY;");
    await pliktro('ArrowLeft');   // η επιλογή του K1.1 στο 3D τον είχε ανοίξει
    assert.equal(await s.trexe(`return document.querySelector('${O1}').getAttribute('aria-expanded');`), 'false');
    await pliktro('ArrowRight', 'ArrowRight');
    assert.match(await estiasmeno(), /^ΦΕΡΩΝ/, '3D-ΟΜΑΔΕΣ-01: πρώτα ο φέρων (Α), μετά τα κουφώματα (Β)');
    await pliktro('ArrowRight', 'ArrowDown', ' ');
    assert.deepEqual([await estiasmeno(), await tsek('[data-k="1#0"]'), await tsek(O1)], ['K1.1', 'false', 'mixed']);
    await pliktro(' ', 'Enter');
    assert.equal(await tsek('[data-k="1#0"]'), 'true');
    await s.perimene(`document.querySelector('[data-k="1#0"]').getAttribute('aria-current') === 'true'`);
    await pliktro('ArrowLeft');
    assert.match(await estiasmeno(), /^ΦΕΡΩΝ/);
    await pliktro('ArrowLeft', 'ArrowDown');
    assert.match(await estiasmeno(), /^ΚΟΥΦΩΜΑΤΑ/, 'κλειστή ομάδα: τα παιδιά της δεν μετρούν στα βέλη');
    await pliktro('ArrowDown');
    assert.match(await estiasmeno(), /^2ος όροφος/);
    assert.equal(await s.trexe(`return document.querySelectorAll('.v3-dentro-lista [tabindex="0"]').length;`), 1);
    assert.equal(await s.trexe('return scrollY;'), y, 'τα πλήκτρα δεν κυλούν τη σελίδα');   // πριν από το Tab: η εστίαση έξω από το δέντρο φέρνει ό,τι εστιάστηκε στην οθόνη (browser)
    await pliktro('Tab');
    assert.equal(await s.trexe(`return !!document.activeElement.closest('.v3-dentro-lista');`), false, 'δεύτερο Tab → έξω από το δέντρο');

    // αποτελέσματα αναζήτησης: και εκεί κουτάκι
    await s.trexe(`const i = document.querySelector('.v3-dentro-anaz input'); i.value = 'τοιχος'; i.dispatchEvent(new Event('input', {bubbles: true}));`);
    await s.perimene(`document.querySelectorAll('.v3-dentro-st').length === 2 && !document.querySelector('.v3-dentro-orofos')`);
    await mati(TOIX);
    assert.deepEqual([await tsek(TOIX), await koumpi('ΦΕΡΩΝ')], ['false', 'mixed']);
    await mati(TOIX);

    // όλα ξανά ορατά = η αρχική εικόνα
    await s.trexe(`const i = document.querySelector('.v3-dentro-anaz input'); i.value = ''; i.dispatchEvent(new Event('input', {bubbles: true}));`);
    await s.perimene(`document.querySelector('.v3-dentro-orofos')`);
    await s.klikSe(...await s.trexe(`const e = document.querySelector('#v3'); e.scrollIntoView({block: 'center'}); const b = e.getBoundingClientRect(); return [b.left + 8, b.bottom - 8];`));   // κενό: καμία επιλογή
    await s.klik('#v3iso'); await iremia3D(s);
    assert.equal(await eikona(), arxiki);
    // 3D-ΟΡΑΤ-01 σημ. 1: το κουμπί λέει τι ισχύει στους ορόφους που φαίνονται τώρα· «μερικώς» με καθαρή ένδειξη
    const anoixeO2 = async () => { await s.perimene(`document.querySelector('${O2}')`); if (!await s.trexe(`return !!document.querySelector(${JSON.stringify(FER)});`)) await s.klik(O2); };
    await anoixeO2(); await mati(FER);
    assert.equal(await koumpi('ΦΕΡΩΝ'), 'mixed', '«Ως εδώ» 2ος: ο 1ος δείχνει ακόμη το ΦΕΡΩΝ του');
    assert.equal(await s.trexe(`return getComputedStyle(document.querySelector('#v3layers [data-l3="ΦΕΡΩΝ"]'), '::after').content;`), '"μερικά κρυμμένα"');
    await s.klik('#floors [data-f="1"]');
    await s.perimene(`${ETOIMO} === '1ος όροφος'`);
    assert.equal(await koumpi('ΦΕΡΩΝ'), 'true', 'στον 1ο δεν φαίνεται ο 2ος: όχι «μερικώς» από κάτι που δεν βλέπεις');
    await s.klik('#floors [data-f="2"]');
    await s.perimene(`${ETOIMO} === '2ος όροφος'`);
    assert.equal(await koumpi('ΦΕΡΩΝ'), 'mixed');
    await s.klik('#v3layers [data-l3="ΦΕΡΩΝ"]');
    assert.equal(await koumpi('ΦΕΡΩΝ'), 'true', 'κλικ στο «μερικώς» = όλα ορατά, όπως το κουτάκι του δέντρου');
    await anoixeO2();
    assert.equal(await tsek(FER), 'true');
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver/.test(k)), []);
  } finally { await s.kleise(); }
});

test('v3.oratotita με αληθινή φόρτωση GLB: όροφος που φορτώνει μετά, πλέγματα που δεν σχεδιάζονται, BCF δίπλα στα ClippingPlanes', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi() });
  try {
    const r = await s.trexe(`
      const M = await import('/v3/index.js'), vasi = async p => JSON.parse(await (await fetch('/__vasi/montela/${PROEPILOGI}/' + p)).json());
      const cv = document.createElement('canvas'); cv.style.cssText = 'width:300px;height:200px'; document.body.append(cv);
      const v3 = M.dimiourgia(cv, { euretirio: await vasi('index'), fortosi: vasi, orofos: '1', leitourgia: 'one' }), ap = {};
      const plegmata = f => v3.eswteriko.FL.get(f).meshes.map(m => [m.userData.ly, m.visible]);
      await v3.orofos('1');
      ap.enas = v3.oratotita.katastasi();
      v3.epipedo('ΦΕΡΩΝ', false);
      await v3.orofos('2', 'all');
      ap.plegmata = [plegmata('1'), plegmata('2')];
      ap.oloi = v3.oratotita.katastasi();
      await v3.epilogi.stoixeio('2', 2); v3.epilogi.monoAuto();
      ap.mono = v3.oratotita.katastasi();
      v3.epilogi.krypse(); ap.kryfa = v3.epilogi.kryfa();
      v3.epilogi.deixeOla(); ap.telos = v3.oratotita.katastasi();
      ap.tomi = v3.tomi.katastasi().epipeda.length;
      v3.katastrofi(); cv.remove();
      return ap;`);
    assert.deepEqual([r.enas.afortotoi, r.enas.visibility], [['2'], { default_visibility: false, exceptions: ['gid-1-1', 'gid-1-2', 'gid-1-3'].map(ifc_guid => ({ ifc_guid })) }]);
    assert.deepEqual(r.plegmata, [[['ΦΕΡΩΝ', false], ['ΚΟΥΦΩΜΑΤΑ', true]], [['ΦΕΡΩΝ', false], ['ΚΟΥΦΩΜΑΤΑ', true]]]);
    assert.deepEqual(r.oloi.visibility, { default_visibility: false, exceptions: [{ ifc_guid: 'gid-1-3' }, { ifc_guid: 'gid-2-3' }] });
    assert.deepEqual([r.mono.visibility, r.mono.mono], [{ default_visibility: false, exceptions: [{ ifc_guid: 'gid-2-3' }] }, { orofos: '2', id: 2 }]);
    assert.equal(r.kryfa, 6);
    assert.deepEqual(r.telos.visibility, { default_visibility: true, exceptions: [] });
    assert.equal(r.tomi, 1);
  } finally { await s.kleise(); }
});
