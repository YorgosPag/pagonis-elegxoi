// 3D-HOVER-01 (#48), στην αληθινή σελίδα σε Chromium: ετικέτα «όνομα · κατηγορία · όροφος» μετά από ακινησία του δείκτη,
// όχι κατά το σύρσιμο, Esc την κλείνει (WCAG 2.1 §1.4.13), μένει με τον δείκτη πάνω της, και με παρατεταμένο άγγιγμα.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium, klasiko3D } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import './v3_three.mjs';

const { keimenoPerasmatos, INFO_MS } = await import('../../public/v3/perasma.js');

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const yp = ms => new Promise(r => setTimeout(r, ms));
const KEIMENO = 'K1.1 · ΦΕΡΩΝ · 1ος όροφος';

test('keimenoPerasmatos: όνομα / κωδικός · κατηγορία · όροφος, χωρίς κενά μέρη', () => {
  assert.equal(keimenoPerasmatos({ kod: 'Π5', n: 'ΠΛΑΚΑ', ly: 'ΦΕΡΩΝ' }, '5ος'), 'Π5 · ΦΕΡΩΝ · 5ος');
  assert.equal(keimenoPerasmatos({ n: 'ΠΛΑΚΑ' }, '5ος'), 'ΠΛΑΚΑ · 5ος');
  assert.equal(keimenoPerasmatos({ n: 'ΠΛΑΚΑ', ly: 'ΦΕΡΩΝ' }, ''), 'ΠΛΑΚΑ · ΦΕΡΩΝ');
  assert.equal(keimenoPerasmatos(null, '5ος'), '');
  assert.equal(keimenoPerasmatos({ n: 'ΠΟΡΤΕΣ_3×5', tag: 'Κ2.01', ly: 'ΚΟΥΦΩΜΑΤΑ' }, '2ος'), 'ΠΟΡΤΕΣ_3×5 · Κ2.01 · ΚΟΥΦΩΜΑΤΑ · 2ος', '#281: σήμα IFC Tag δίπλα στο όνομα');
});

test('ετικέτα στο πέρασμα: μετά από ακινησία · όχι στο σύρσιμο · Esc · μένει με τον δείκτη πάνω της · παρατεταμένο άγγιγμα', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const info = () => s.trexe(`const e = document.querySelector('.v3-perasma-info'); return e && !e.hidden ? e.textContent : '';`);
  const pontiki = (type, x, y, extra = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const pliktro = key => s.cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code: key, windowsVirtualKeyCode: 27 })
    .then(() => s.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: 27 }));
  try {
    await s.perimene(FORTOSE);
    await klasiko3D(s);   // V3-ΠΡΟΕΠ-01: Ως εδώ · Επίπεδα · Ορθογραφική, όπως το μετρά το τεστ
    if (await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;')) await s.klik('#v3cuts [data-c=h]');
    // από ανατολικά, στο ύψος 1,5: η κολώνα (K1.1) μπροστά
    await s.trexe(`__v3.kamera.orise({ provoli: 'prooptiki', thesi: [4, 1.5, -5], stoxos: [-4.7, 1.5, -5] }, false);`);
    await yp(400);
    const [x, y] = await s.trexe(`const e = document.querySelector('#v3'); e.scrollIntoView({block: 'center'}); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`);

    // ακινησία: πρώτα τίποτα (να μην αναβοσβήνει), μετά η ετικέτα, κάτω δεξιά από τον δείκτη (δεν τον καλύπτει)
    // χρόνος εμφάνισης της πληροφορίας: μετριέται στη σελίδα (χρόνος κίνησης → χρόνος εμφάνισης), όχι με ύπνο του τεστ: ανεξάρτητο από τον φόρτο του υπολογιστή
    await s.trexe(`window.__kinisiT = null; window.__infoT = null;
      addEventListener('pointermove', () => { __kinisiT = performance.now(); __infoT = null; }, true);
      new MutationObserver(() => { const e = document.querySelector('.v3-perasma-info');
        if (e && !e.hidden && __kinisiT != null && __infoT == null) __infoT = performance.now(); })
        .observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });`);
    await pontiki('mouseMoved', x, y);
    await s.perimene('window.__infoT != null', 'φάνηκε η ετικέτα');
    const [kinisiT, infoT] = await s.trexe('return [__kinisiT, __infoT];');
    assert.ok(infoT - kinisiT >= INFO_MS - 1, `όχι αμέσως: φάνηκε ${Math.round(infoT - kinisiT)} ms μετά την κίνηση (ελάχιστο ${INFO_MS})`);
    assert.equal(await info(), KEIMENO);
    const r = await s.trexe(`const b = document.querySelector('.v3-perasma-info').getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom];`);
    assert.ok(r[0] > x && r[1] > y, `δεν καλύπτει τον δείκτη: ${r}`);

    // ο δείκτης πάνω στην ετικέτα: μένει (WCAG 1.4.13, «hoverable»)
    await pontiki('mouseMoved', (r[0] + r[2]) / 2, (r[1] + r[3]) / 2); await yp(700);
    assert.equal(await info(), KEIMENO, 'μένει όσο ο δείκτης είναι πάνω της');

    // Esc: κλείνει χωρίς να κουνηθεί ο δείκτης· δεν ξανανοίγει για το ίδιο στοιχείο
    await pontiki('mouseMoved', x, y); await yp(100);
    await pliktro('Escape'); await yp(50);
    assert.equal(await info(), '', 'Esc');
    await pontiki('mouseMoved', x + 1, y); await yp(700);
    assert.equal(await info(), '', 'το ίδιο στοιχείο: μένει κλειστή');

    // έξω από το 3D: τίποτα· πάλι μέσα: ξανά η ετικέτα
    await pontiki('mouseMoved', 5, 5); await yp(700);
    assert.equal(await info(), '');
    await pontiki('mouseMoved', x, y); await yp(700);
    assert.equal(await info(), KEIMENO, 'νέο πέρασμα: ξανά');

    // σύρσιμο (περιστροφή): η ετικέτα φεύγει και δεν έρχεται
    await pontiki('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 });
    assert.equal(await info(), '', 'το πάτημα την κλείνει');
    for (let k = 1; k <= 3; k++) { await pontiki('mouseMoved', x - k, y, { button: 'left', buttons: 1 }); await yp(30); }
    await yp(700);
    assert.equal(await info(), '', 'όχι κατά το σύρσιμο');
    await pontiki('mouseReleased', x - 3, y, { button: 'left', buttons: 0, clickCount: 1 });
    await pontiki('mouseMoved', 5, 5); await yp(300);
    await s.trexe(`__v3.kamera.orise({ provoli: 'prooptiki', thesi: [4, 1.5, -5], stoxos: [-4.7, 1.5, -5] }, false);`);
    await yp(400);

    // αφή: σύντομο άγγιγμα = τίποτα· παρατεταμένο = η ετικέτα, που μένει μετά το σήκωμα του δαχτύλου ως το επόμενο άγγιγμα
    await s.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await s.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await yp(700);
    assert.equal(await info(), '', 'σύντομο άγγιγμα');
    await s.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await yp(800);
    assert.equal(await info(), KEIMENO, 'παρατεταμένο άγγιγμα');
    await s.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await yp(200);
    assert.equal(await info(), KEIMENO, 'μένει μετά το σήκωμα');
    await s.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x - 200, y }] });
    await yp(100);
    assert.equal(await info(), '', 'νέο άγγιγμα: κλείνει');
    await s.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});

test('πέρασμα σε κενό μέσα στο 3D: ούτε τονισμός ούτε ετικέτα· από στοιχείο σε κενό: σβήνουν και τα δύο', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const info = () => s.trexe(`const e = document.querySelector('.v3-perasma-info'); return e && !e.hidden ? e.textContent : '';`);
  const fotismena = () => s.trexe(`return [...__v3.eswteriko.FL.values()].flatMap(r => r.feats.map((f, i) => (r.kat.get(i, 2) ? f.n : null))).filter(Boolean).join();`);
  const pontiki = (x, y) => s.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  try {
    await s.perimene(FORTOSE);
    await klasiko3D(s);   // V3-ΠΡΟΕΠ-01: Ως εδώ · Επίπεδα · Ορθογραφική, όπως το μετρά το τεστ
    if (await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;')) await s.klik('#v3cuts [data-c=h]');
    const [x, y] = await s.trexe(`const e = document.querySelector('#v3'); e.scrollIntoView({block: 'center'}); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`);

    // πρώτα πάνω στην κολώνα: τονισμός και ετικέτα (το ίδιο σημείο με το προηγούμενο τεστ)
    await s.trexe(`__v3.kamera.orise({ provoli: 'prooptiki', thesi: [4, 1.5, -5], stoxos: [-4.7, 1.5, -5] }, false);`);
    await yp(400);
    await pontiki(x, y);
    await s.perimene(`(document.querySelector('.v3-perasma-info')?.textContent || '') === ${JSON.stringify(KEIMENO)} && !document.querySelector('.v3-perasma-info').hidden`, 'ετικέτα πάνω στην κολώνα');
    assert.equal(await fotismena(), 'ΚΟΛΩΝΑ_1_1');

    // η κάμερα κοιτάζει μακριά από το κτίριο (ανατολικά): στο κέντρο δεν υπάρχει τίποτα
    await s.trexe(`__v3.kamera.orise({ provoli: 'prooptiki', thesi: [20, 1.5, -5], stoxos: [40, 1.5, -5] }, false);`);
    await yp(400);
    await pontiki(x + 1, y);
    await s.perimene(`!document.querySelector('.v3-perasma-info') || document.querySelector('.v3-perasma-info').hidden`, 'η ετικέτα σβήνει στο κενό');
    await yp(700);   // πάνω από INFO_MS ακίνητος στο κενό
    assert.equal(await info(), '', 'καμία ετικέτα στο κενό');
    assert.equal(await fotismena(), '', 'κανένας τονισμός στο κενό');
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
