// ΔΙΑΓ-02 (#431 / #437) · ΜΕΤ-ΣΕΛ (pagonis-bim#305) στην αληθινή σελίδα, σε Chromium: τα κουμπιά «Διαγραφή» και «Μετακίνηση»
// δίπλα στην «Κάμερα» του 3D. Χωρίς επιλογή ανενεργά· με ένα στοιχείο (GlobalId) γράφουν θέμα-εντολή (BCF TopicType «Διαγραφή» /
// «Μετακίνηση») στην αποθήκη θεμάτων, με όψη. «Όχι» / Ακύρωση / Esc = τίποτα. Πάνω από 5 m ρωτά. Και από μέσα με το ανθρωπάκι (#449).
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
// __v3 = ο viewer· __grammena = κάθε θέμα που η σελίδα έδωσε στην αποθήκη (ίδιο αντικείμενο, πριν από τη βάση)
const GRAPSE = 'return !!(t && await A.prosthese(t));';
const allagi = (p, k) => {
  if (p !== '/index.html') return k;
  assert.equal(k.split(GRAPSE).length, 2, 'η σύνδεση των εντολών στη σελίδα (grapse)');
  return k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;")
    .replace(GRAPSE, `(window.__grammena ||= []).push(t); ${GRAPSE}`);
};
const DIAG = '.v3-diagrafi', MET = '.v3-metakinisi', PANEL = '.v3-metakinisi-panel';
const LAVI = '.v3-mesa-anthropaki', MESA = '.v3-mesa-mesa';
const TOIXOS = { orofos: '1', id: 1 };   // selida_pseytika: KLASEIS[1] = IfcWall (όχι φέρον), gid από το dedomena3d
const katharh = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

const anoixe = async vasi => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', allagi });
  await s.perimene(FORTOSE);
  await s.perimene(`document.querySelector('#v3entoles ${DIAG}') && document.querySelector('#v3entoles ${MET}')`, 'τα κουμπιά των εντολών');
  // window.confirm της σελίδας: γράφει την ερώτηση και απαντά __apantisi (κανένας διάλογος δεν μένει ανοιχτός στο headless)
  await s.trexe(`window.__rotiseis = []; window.__apantisi = false; window.confirm = k => { __rotiseis.push(k); return __apantisi; }; window.__grammena = [];`);
  return s;
};
const energo = (s, sel) => s.trexe(`return document.querySelector(${JSON.stringify(sel)}).getAttribute('aria-disabled') === 'false';`);
const grammena = s => s.trexe('return __grammena.map(t => ({ typos: t.thema.typos, stoixeia: t.thema.stoixeia, entoli: t.entoli, guid: t.thema.guid, opseis: t.opseis.length }));');
const dialexe = (s, x) => s.trexe(`__v3.epilogi.polla([${JSON.stringify(x)}], 'nea'); return true;`);
const gidTou = (s, x) => s.trexe(`return __v3.stoixeia(${JSON.stringify(x.orofos)})[${x.id}].gid;`);
const aitimata = s => s.trexe(`const E = await import('/v3/entoles.js'); return E.aitimataApoThemata(__grammena);`);
const grapseDx = (s, v) => s.trexe(`const i = document.querySelector('.v3-metakinisi-dx'); i.value = ${JSON.stringify(v)};
  i.dispatchEvent(new Event('input', { bubbles: true })); return true;`);

test('«Διαγραφή» και «Μετακίνηση» στη σελίδα: ανενεργά χωρίς επιλογή, θέμα-εντολή με όψη, «Όχι» / Ακύρωση / Esc = τίποτα, όριο 5 m', EPILOGES, async () => {
  const s = await anoixe(pseytikiVasi({ klasi: true, dedomena3d: true }));
  try {
    assert.deepEqual([await energo(s, DIAG), await energo(s, MET)], [false, false], 'χωρίς επιλογή: ανενεργά');
    assert.equal(await s.trexe(`return document.querySelector('#v3entoles').getBoundingClientRect().height <= 50;`), true,
      'το κρυμμένο πάνελ της «Μετακίνησης» δεν πιάνει χώρο (αλλιώς μετακινεί τον καμβά του 3D)');
    // ο λόγος φαίνεται στο tooltip της γραμμής εργαλείων, με το ποντίκι πάνω στο ανενεργό κουμπί
    const [dx, dy] = await s.trexe(`const e = document.querySelector('${DIAG}'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`);
    await s.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: dx, y: dy });
    await s.perimene(`!document.querySelector('.v3-tip').hidden && document.querySelector('.v3-tip').textContent.includes('Διάλεξε ένα στοιχείο')`, 'ο λόγος στο tooltip', 5000);
    await s.klik(DIAG);
    assert.deepEqual([await s.trexe('return __rotiseis.length;'), (await grammena(s)).length], [0, 0], 'ανενεργό: ούτε ερώτηση ούτε θέμα');

    await dialexe(s, TOIXOS);
    await s.perimene(`document.querySelector('${DIAG}').getAttribute('aria-disabled') === 'false'`, 'η «Διαγραφή» ενεργή με επιλογή');
    assert.equal(await energo(s, MET), true);
    const gid = await gidTou(s, TOIXOS);

    // «Διαγραφή» → ερώτηση· «Όχι» = τίποτα, «Ναι» = θέμα «Διαγραφή»
    await s.klik(DIAG);
    await s.perimene('__rotiseis.length === 1', 'η ερώτηση της διαγραφής');
    assert.equal((await grammena(s)).length, 0, '«Όχι»: κανένα θέμα');
    await s.trexe('__apantisi = true; return true;');
    await s.klik(DIAG);
    await s.perimene('__grammena.length === 1', 'το θέμα «Διαγραφή»');
    const [d] = await grammena(s);
    assert.equal(d.typos, 'Διαγραφή');
    assert.equal(d.entoli.entoli, 'diagrafi');
    assert.deepEqual(d.stoixeia, [gid]);
    assert.equal(d.opseis, 1, 'με την όψη');

    // Delete (όχι σε πεδίο) = «Διαγραφή»· «Όχι» = τίποτα
    await s.trexe('__apantisi = false; document.activeElement?.blur?.(); return true;');
    await s.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46 });
    await s.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46 });
    await s.perimene('__rotiseis.length === 3', 'το Delete ρωτά');
    assert.equal((await grammena(s)).length, 1);

    // «Μετακίνηση»: πάνελ + φάντασμα / βελάκια· dx = 0,25 → θέμα «Μετακίνηση» και το αίτημα JSON του pagonis-bim
    await s.klik(MET);
    await s.perimene(`!document.querySelector('${PANEL}').hidden`, 'το πάνελ της μετακίνησης');
    assert.equal(await s.trexe('return __v3.metakinisi.energi();'), true, 'φάντασμα και βελάκια στο 3D');
    await grapseDx(s, '0,25');
    assert.deepEqual(await s.trexe('return __v3.metakinisi.metatopisi();'), { dx: 0.25, dy: 0, dz: 0 }, 'το φάντασμα ακολουθεί τα πεδία');
    await s.klik('.v3-metakinisi-apostoli');
    await s.perimene('__grammena.length === 2', 'το θέμα «Μετακίνηση»');
    const m = (await grammena(s))[1];
    assert.equal(m.typos, 'Μετακίνηση');
    assert.deepEqual(m.stoixeia, [gid]);
    assert.deepEqual(await aitimata(s), [{ entoli: 'metakinisi', guid: gid, parametroi: { dx: 0.25, dy: 0, dz: 0 }, themaId: m.guid }]);
    assert.equal(await s.trexe(`return document.querySelector('${PANEL}').hidden && !__v3.metakinisi.energi();`), true, 'μετά την αποστολή κλείνει');

    // πάνω από το όριο (6 m > 5 m): ερώτηση· «Όχι» = τίποτα, το πάνελ μένει· Esc = ακύρωση
    const rot = await s.trexe('return __rotiseis.length;');
    await s.klik(MET);
    await s.perimene(`!document.querySelector('${PANEL}').hidden`);
    await grapseDx(s, '6');
    await s.klik('.v3-metakinisi-apostoli');
    await s.perimene(`__rotiseis.length === ${rot + 1}`, 'ερώτηση πάνω από 5 m');
    assert.match(await s.trexe('return __rotiseis.at(-1);'), /5/);
    assert.equal((await grammena(s)).length, 2, '«Όχι»: κανένα θέμα');
    assert.equal(await s.trexe(`return !document.querySelector('${PANEL}').hidden;`), true);
    await s.trexe(`document.querySelector('.v3-metakinisi-dx').focus(); return true;`);
    await s.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await s.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await s.perimene(`document.querySelector('${PANEL}').hidden && !__v3.metakinisi.energi()`, 'Esc = ακύρωση');

    // «Ακύρωση» και αλλαγή επιλογής = τίποτα
    await s.klik(MET);
    await grapseDx(s, '1');
    await s.klik('.v3-metakinisi-akyrosi');
    assert.equal(await s.trexe(`return document.querySelector('${PANEL}').hidden;`), true);
    await s.klik(MET);
    await grapseDx(s, '1');
    await s.trexe(`__v3.epilogi.polla([], 'nea'); return true;`);
    await s.perimene(`document.querySelector('${PANEL}').hidden && document.querySelector('${MET}').getAttribute('aria-disabled') === 'true'`, 'άλλη επιλογή = ακύρωση');
    assert.equal((await grammena(s)).length, 2, 'καμία ακύρωση δεν έστειλε τίποτα');
    assert.deepEqual(katharh(s), []);
  } finally { await s.kleise(); }
});

test('από μέσα με το ανθρωπάκι (#449): η επιλογή ενεργοποιεί τις εντολές, «Μετακίνηση» με Enter και «Διαγραφή» με Delete, χωρίς έξοδο', EPILOGES, async () => {
  const s = await anoixe(pseytikiVasi({ xoroi: true, klasi: true, dedomena3d: true }));
  const mesa = () => s.trexe(`return !document.querySelector(${JSON.stringify(MESA)}).hidden;`);
  try {
    await s.perimene(`document.querySelector(${JSON.stringify(LAVI)})?.getAttribute('aria-disabled') === 'false'`, 'ανθρωπάκι ενεργό');
    await s.klik(LAVI);
    await s.perimene(`!document.querySelector(${JSON.stringify(MESA)}).hidden`, 'μέσα');

    // κλικ μέσα = επιλογή του viewer (mesa.js)· οι εντολές ακολουθούν ό,τι διαλέχτηκε (ή τίποτα)
    const kentro = await s.trexe(`const b = document.querySelector('#v3').getBoundingClientRect();
      return [b.left + b.width / 2, (Math.max(b.top, 0) + Math.min(b.bottom, innerHeight)) / 2];`);
    await s.klikSe(kentro[0], kentro[1]);
    const [anamenomeno, pragmatiko] = await s.trexe(`const E = await import('/v3/entoles.js');
      const ep = __v3.epilogi.epilegmena().map(x => (__v3.stoixeia(x.orofos) || [])[x.id]).filter(Boolean);
      await new Promise(r => setTimeout(r, 50));
      return [E.mporeiNaZitisei({ syndedemenos: true, epilegmena: ep }).ok, document.querySelector('${DIAG}').getAttribute('aria-disabled') === 'false'];`);
    assert.equal(pragmatiko, anamenomeno, 'η «Διαγραφή» ακολουθεί την επιλογή από μέσα');
    assert.equal(await mesa(), true);

    // ένα στοιχείο με GlobalId, ακόμη μέσα
    await dialexe(s, TOIXOS);
    await s.perimene(`document.querySelector('${MET}').getAttribute('aria-disabled') === 'false'`, 'η «Μετακίνηση» ενεργή από μέσα');
    const gid = await gidTou(s, TOIXOS);
    await s.trexe(`document.querySelector('${MET}').click(); return true;`);
    await s.perimene(`!document.querySelector('${PANEL}').hidden && __v3.metakinisi.energi()`, 'πάνελ και βελάκια από μέσα');
    await grapseDx(s, '0,1');
    await s.trexe(`document.querySelector('.v3-metakinisi-dx').focus(); return true;`);
    await s.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await s.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    await s.perimene('__grammena.length === 1', 'Enter = αποστολή');
    assert.equal(await s.trexe('return __rotiseis.length;'), 0, 'κάτω από το όριο: καμία ερώτηση');
    const [m] = await grammena(s);
    assert.equal(m.typos, 'Μετακίνηση');
    assert.deepEqual(await aitimata(s), [{ entoli: 'metakinisi', guid: gid, parametroi: { dx: 0.1, dy: 0, dz: 0 }, themaId: m.guid }]);
    assert.equal(await mesa(), true, 'η αποστολή δεν βγάζει έξω');

    // Delete από μέσα (εστίαση στον καμβά): «Ναι» = θέμα «Διαγραφή», μένει μέσα
    await s.trexe(`__apantisi = true; document.querySelector('#v3').focus(); return true;`);
    await s.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46 });
    await s.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46 });
    await s.perimene('__grammena.length === 2', 'Delete = «Διαγραφή» από μέσα');
    const d = (await grammena(s))[1];
    assert.equal(d.typos, 'Διαγραφή');
    assert.deepEqual(d.stoixeia, [gid]);
    assert.equal(await mesa(), true, 'η διαγραφή δεν βγάζει έξω');
    assert.deepEqual(katharh(s), []);
  } finally { await s.kleise(); }
});
