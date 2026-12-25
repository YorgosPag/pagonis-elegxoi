// ΕΠΙΛ-01 (#87), σημ. 3–5, στην αληθινή σελίδα σε Chromium: πολλαπλή επιλογή (Ctrl+κλικ), ανάλυση επιλογής
// (Στοιχείο / Ομάδα / Όροφος), «Όμοια» από την κλάση IFC του GLB, παράθυρο window / crossing με Shift + σύρσιμο χωρίς περιστροφή.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium, klasiko3D } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const yp = ms => new Promise(r => setTimeout(r, ms));
const SHIFT = 8, CTRL = 2;

test('πολλαπλή επιλογή: Ctrl+κλικ · ανάλυση Στοιχείο / Ομάδα / Όροφος · Όμοια · παράθυρο window / crossing χωρίς περιστροφή', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true }), query: '?provoli=3d', allagi });
  const pontiki = (type, x, y, extra = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const klik = async (x, y, modifiers = 0) => {
    await pontiki('mouseMoved', x, y, { modifiers });
    await pontiki('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1, modifiers });
    await pontiki('mouseReleased', x, y, { button: 'left', clickCount: 1, modifiers });
    await yp(150);
  };
  // ΤΕΣΤ-ΑΣΤΑΘ-02 (#751): οι κινήσεις με πατημένο κουμπί δηλώνουν και το button: 'left', όπως ένα αληθινό σύρσιμο (και
  // όπως το στέλνουν Puppeteer / Playwright). Με button 'none' ο Chromium θεωρεί το κουμπί αφημένο και ακυρώνει το pointer
  // capture του OrbitControls (lostpointercapture χωρίς release)· τότε το ploigisi.js ξεχνά τον δείκτη και η κάμερα δεν
  // γυρίζει. Συνέβαινε μόνο όταν το capture είχε προλάβει να ενεργοποιηθεί πριν από την πρώτη κίνηση, γι' αυτό ήταν ασταθές.
  const syre = async (a, b, modifiers = SHIFT) => {
    await pontiki('mouseMoved', a[0], a[1], { modifiers });
    await pontiki('mousePressed', a[0], a[1], { button: 'left', buttons: 1, clickCount: 1, modifiers });
    for (let t = 1; t <= 6; t++) await pontiki('mouseMoved', a[0] + (b[0] - a[0]) * t / 6, a[1] + (b[1] - a[1]) * t / 6, { button: 'left', buttons: 1, modifiers });
    await pontiki('mouseReleased', b[0], b[1], { button: 'left', clickCount: 1, modifiers });
    await yp(150);
  };
  const epilegmena = () => s.trexe(`return __v3.epilogi.epilegmena().map(k => __v3.stoixeia(k.orofos)[k.id].n).sort().join();`);
  const grammi = () => s.trexe(`return document.querySelector('.v3-grammi-epilogis [role=status]').textContent;`);
  const kamera = () => s.trexe(`return __v3.eswteriko.camera.position.toArray().map(v => v.toFixed(3)).join();`);
  const analysi = t => s.trexe(`const e = document.querySelector('.v3-grammi-epilogis select'); e.value = '${t}'; e.dispatchEvent(new Event('change')); return __v3.epilogi.analysi();`);
  try {
    await s.perimene(FORTOSE);
    await klasiko3D(s);   // V3-ΠΡΟΕΠ-01: Ως εδώ · Επίπεδα · Ορθογραφική, όπως το μετρά το τεστ
    await s.trexe('__v3.tomi.orizontia(false);');   // ΤΟΜ-ΜΑΧ-01: ρητά χωρίς οριζόντια (στο άνοιγμα δεν κόβει, αλλά η αλλαγή ορόφου θα την ξεκινούσε)
    await s.trexe(`await __v3.orofos('1', 'one');`);
    // από ανατολικά, στο ύψος 2,5 (πάνω από το τζάμι): η κολώνα (K1.1) μπροστά και ο τοίχος πίσω της, που φαίνεται και δίπλα της
    await s.trexe(`__v3.kamera.orise({ provoli: 'prooptiki', thesi: [12, 2.5, -5], stoxos: [-4.7, 2.5, -5] }, false);`);
    await yp(400);
    // το πάνελ ανοίγει με την πρώτη επιλογή και ο καμβάς στενεύει (ΚΑΤ-ΕΡΓ-01): κέντρο και κενό μετριούνται τη στιγμή του κλικ
    const thesi = () => s.trexe(`const e = document.querySelector('#v3'); e.scrollIntoView({block: 'center'}); const b = e.getBoundingClientRect(); const c = __v3.eswteriko.renderer.domElement, x = b.left + b.width / 2;
      // κάτω από όλα, μέσα στον καμβά και όχι πάνω σε στοιχείο της σελίδας που τον σκεπάζει
      const k = [30, 45, 60, 80, 100].map(d => b.bottom - d).find(y => document.elementFromPoint(x, y) === c);
      return [x, b.top + b.height / 2, k];`);
    const kentro = async (m = 0) => { const [x, y] = await thesi(); return klik(x, y, m); };
    const keno = async () => { const [x, , kato] = await thesi(); assert.ok(kato, 'σημείο κενού μέσα στον καμβά'); return klik(x, kato); };   // καθαρίζει την επιλογή και τον κύκλο του ξανά-κλικ
    assert.equal(await s.trexe(`return !!document.querySelector('.v3-grammi-epilogis') && document.querySelector('.v3-grammi-epilogis select').value;`), 'stoixeio');

    // κλικ = ένα · Ctrl+κλικ σε άλλο σημείο (ο τοίχος, δίπλα στην κολώνα) = πρόσθεση · ξανά Ctrl+κλικ = αφαίρεση
    await kentro();
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1');
    assert.equal(await grammi(), '');
    const [xt, yt] = await s.trexe(`const v = new __v3.eswteriko.camera.position.constructor(-4.7, 2.5, -8.2).project(__v3.eswteriko.camera), b = __v3.eswteriko.renderer.domElement.getBoundingClientRect();
      return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height];`);
    await klik(xt, yt, CTRL);
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1,ΤΟΙΧΟΣ_1_2');
    assert.equal(await grammi(), '2 επιλεγμένα');
    assert.equal(await s.trexe('return __v3.epilogi.trexousa().stoixeio.n;'), 'ΤΟΙΧΟΣ_1_2', 'τρέχον = το τελευταίο κλικ');
    await klik(xt, yt, CTRL);
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1');
    await keno(); assert.equal(await epilegmena(), '', 'κλικ στο κενό: καθαρίζει');

    // ανάλυση επιλογής: Όροφος = όλα του ορόφου · Ομάδα = ίδιος γονέας (εδώ μόνο η κολώνα έχει goneas· το p είναι διαδρομή σκηνής) · τιμή θυμάται το γεγονός
    assert.equal(await analysi('orofos'), 'orofos');
    await keno(); await kentro();
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1,ΤΖΑΜΙ_1_3,ΤΟΙΧΟΣ_1_2');
    assert.equal(await s.trexe(`return document.querySelectorAll('.v3-dentro-lista [aria-selected=true]').length <= 3;`), true);
    assert.equal(await analysi('omada'), 'omada');
    await keno(); await kentro();
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1');
    await analysi('stoixeio');

    // όμοια: ίδια κλάση IFC + τύπος, στους ορόφους που φαίνονται (ένας → μόνο η κολώνα, όλοι → και του 2ου)
    await s.trexe(`document.querySelector('.v3-grammi-epilogis button:nth-of-type(2)').click();`);
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1');
    await s.trexe(`await __v3.orofos('1', 'all');`); await yp(300);
    await keno(); await kentro();
    await s.trexe(`document.querySelector('.v3-grammi-epilogis button:nth-of-type(2)').click();`);
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1,ΚΟΛΩΝΑ_2_1');
    assert.equal(await grammi(), '2 επιλεγμένα');
    await s.trexe(`await __v3.orofos('1', 'one');`); await yp(300);

    // παράθυρο: μικρό ορθογώνιο γύρω από το κέντρο. Window (→) = τίποτα ολόκληρο μέσα· crossing (←) = κολώνα + τοίχος πίσω
    const [x, y] = await thesi();
    const prin = await kamera();
    await syre([x - 20, y - 20], [x + 20, y + 20]);
    assert.equal(await epilegmena(), '', 'window: τίποτα ολόκληρο μέσα');
    await syre([x + 20, y + 20], [x - 20, y - 20]);
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1,ΤΟΙΧΟΣ_1_2', 'crossing: ό,τι ακουμπά');
    assert.equal(await kamera(), prin, 'το σύρσιμο με Shift δεν γύρισε την κάμερα');
    // window γύρω από όλη την κολώνα
    const [k0, k1] = await s.trexe(`const c = __v3.eswteriko.camera, b = __v3.eswteriko.renderer.domElement.getBoundingClientRect(), V = c.position.constructor;
      const p = []; for (const a of [-1, 1]) for (const bb of [0, 3]) for (const cc of [-6, -4]) { const v = new V(a, bb, cc).project(c); p.push([b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]); }
      const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
      return [[Math.min(...xs) - 4, Math.min(...ys) - 4], [Math.max(...xs) + 4, Math.max(...ys) + 4]];`);
    await syre(k0, k1);
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1', 'window: μόνο ό,τι είναι ολόκληρο μέσα');
    // Ctrl + crossing = πρόσθεση
    await syre([x + 20, y + 20], [x - 20, y - 20], SHIFT | CTRL);
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1,ΤΟΙΧΟΣ_1_2');

    // εργαλείο «Παράθυρο»: σύρσιμο χωρίς Shift
    await s.trexe(`document.querySelector('.v3-grammi-epilogis button').click();`);
    assert.equal(await s.trexe(`return document.querySelector('.v3-grammi-epilogis button').getAttribute('aria-pressed');`), 'true');
    await syre([x + 20, y + 20], [x - 20, y - 20], 0);
    assert.equal(await epilegmena(), 'ΚΟΛΩΝΑ_1_1,ΤΟΙΧΟΣ_1_2');
    assert.equal(await kamera(), prin);
    await s.trexe(`__v3.parathyro(false);`);
    // χωρίς εργαλείο και χωρίς Shift: το σύρσιμο γυρίζει την κάμερα, όπως πριν
    // Ένα σύρσιμο, χωρίς επαναλήψεις (#751): περιμένουμε τη συνθήκη «η κάμερα άλλαξε», όχι σταθερό χρόνο
    await syre([x + 20, y + 20], [x - 60, y - 20], 0);
    await s.perimene(`__v3.eswteriko.camera.position.toArray().map(v => v.toFixed(3)).join() !== '${prin}'`, 'το σύρσιμο χωρίς Shift γύρισε την κάμερα', 10_000);
    assert.notEqual(await kamera(), prin);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
