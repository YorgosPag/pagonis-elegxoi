// ΕΠΙΛ-01 (#87), σημ. 1–2, στην αληθινή σελίδα σε Chromium: φωτισμός στο πέρασμα του ποντικιού και Tab / Shift+Tab για
// στοιχεία το ένα πίσω από το άλλο (κολώνα μπροστά, τοίχος πίσω της), ένδειξη «2 από 2», κλικ = ό,τι φωτίζεται.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import './v3_three.mjs';   // το perasma.js φέρνει το three· εδώ μόνο για το PIESI_MS

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const yp = ms => new Promise(r => setTimeout(r, ms));
const PERASMA = 2;   // ylika.KANALI.perasma
const { PIESI_MS } = await import('../../public/v3/perasma.js');

test('πέρασμα: απαλός φωτισμός πριν από το κλικ · Tab / Shift+Tab κατά μήκος της ακτίνας με «Tab: επόμενο (2/2)» · κλικ = ό,τι φωτίζεται · όχι στην αφή', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', allagi });
  const FOTISMENA = `(() => { const r = __v3.eswteriko.FL.get('1'); return r.feats.map((f, i) => r.kat.get(i, ${PERASMA}) ? f.n : null).filter(Boolean).join(); })()`;
  const fotismena = () => s.trexe(`return ${FOTISMENA};`);
  // η ακτίνα του περάσματος τρέχει με χρονόμετρο μετά την κίνηση (perasma.js): αναμονή στο αποτέλεσμα, όχι σταθερός χρόνος (#669)
  const perimeneFos = (n, ti = `φωτίζεται «${n}»`) => s.perimene(`${FOTISMENA} === ${JSON.stringify(n)}`, ti);
  const epilegmeno = n => s.perimene(`__v3.epilogi.trexousa()?.stoixeio.n === ${JSON.stringify(n)}`, `επιλέχθηκε ${n}`);
  const etiketa = () => s.trexe(`const e = document.querySelector('.v3-perasma'); return e && !e.hidden ? e.textContent : '';`);
  const pontiki = (type, x, y, extra = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const tab = shift => s.cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: shift ? 8 : 0 })
    .then(() => s.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: shift ? 8 : 0 }));
  /** Χρώμα του κέντρου του καμβά στο επόμενο καρέ. */
  const kentro = () => s.trexe(`return new Promise(ok => { __v3.sxediase(); requestAnimationFrame(() => requestAnimationFrame(() => { const { renderer } = __v3.eswteriko, gl = renderer.getContext(), b = new Uint8Array(4);
    __v3.sxediase(); requestAnimationFrame(() => { gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); ok([...b.slice(0, 3)]); }); })); });`);
  try {
    await s.perimene(FORTOSE);
    if (await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;')) await s.klik('#v3cuts [data-c=h]');
    // από ανατολικά, στο ύψος 1,5: η κολώνα (K1.1) μπροστά και ο τοίχος πίσω της
    await s.trexe(`__v3.kamera.orise({ provoli: 'prooptiki', thesi: [4, 1.5, -5], stoxos: [-4.7, 1.5, -5] }, false);`);
    await yp(400);
    const [x, y] = await s.trexe(`const e = document.querySelector('#v3'); e.scrollIntoView({block: 'center'}); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2];`);
    const prin = await kentro();

    await pontiki('mouseMoved', x, y);
    await perimeneFos('ΚΟΛΩΝΑ_1_1', 'φωτίζεται ό,τι είναι μπροστά');
    assert.equal(await etiketa(), 'K1.1 · Tab: επόμενο (1/2)');
    const fos = await kentro();
    assert.ok(fos.some((v, k) => Math.abs(v - prin[k]) > 12), `το χρώμα άλλαξε: ${prin} → ${fos}`);
    assert.equal(await s.trexe('return __v3.epilogi.trexousa();'), null, 'το πέρασμα δεν επιλέγει');

    await s.trexe('window.__estia = document.activeElement;');
    await tab(false);
    assert.deepEqual([await fotismena(), await etiketa()], ['ΤΟΙΧΟΣ_1_2', 'ΤΟΙΧΟΣ_1_2 · Tab: επόμενο (2/2)']);
    await tab(false);
    assert.equal(await fotismena(), 'ΚΟΛΩΝΑ_1_1', 'κύκλος: μετά το τελευταίο, πάλι το πρώτο');
    await tab(true);
    assert.equal(await fotismena(), 'ΤΟΙΧΟΣ_1_2', 'Shift+Tab: προς τα πίσω');
    assert.equal(await s.trexe('return document.activeElement === window.__estia;'), true, 'το Tab δεν μετακίνησε την εστίαση');

    // μικρή κίνηση δεν χαλά την επιλογή του Tab· το κλικ επιλέγει τον τοίχο (το κλικ της σελίδας κάνει πρώτα mouseMoved)
    await pontiki('mouseMoved', x + 1, y); await yp(250);
    assert.equal(await fotismena(), 'ΤΟΙΧΟΣ_1_2');
    await s.klikSe(x + 1, y);
    await epilegmeno('ΤΟΙΧΟΣ_1_2');
    assert.match(await s.trexe(`return document.querySelector('#info').textContent;`), /2 \/ 2/);
    await s.klikSe(x + 1, y);
    await epilegmeno('ΚΟΛΩΝΑ_1_1');   // ξανά κλικ: ο κύκλος συνεχίζει από εκεί

    // έξω από το 3D: τίποτα δεν φωτίζεται και το Tab είναι πάλι της σελίδας
    await pontiki('mouseMoved', 5, 5);
    await perimeneFos('', 'έξω από το 3D: τίποτα δεν φωτίζεται');
    assert.equal(await etiketa(), '');

    // αφή: κανένα πέρασμα. Το touchStart και το touchEnd είναι δύο εντολές CDP· σε φορτωμένο CI μπορεί να απέχουν πάνω από
    // PIESI_MS, και τότε η σελίδα ΣΩΣΤΑ το διαβάζει ως παρατεταμένο άγγιγμα (perasma.js) — αυτή ήταν η αστάθεια (#669).
    // Καταγράφουμε στη σελίδα, τη στιγμή που σηκώνεται το δάχτυλο, αν το παρατεταμένο άγγιγμα είχε ήδη γίνει, και ελέγχουμε το αντίστοιχο.
    await s.trexe(`window.__afi = {}; const c = __v3.eswteriko.renderer.domElement;
      c.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') __afi.apo = performance.now(); }, { capture: true, once: true });
      c.addEventListener('pointerup', e => { if (e.pointerType === 'touch') { __afi.eos = performance.now(); __afi.fos = ${FOTISMENA}; } }, { capture: true, once: true });`);
    await s.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await s.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await s.perimene('window.__afi.eos != null', 'σηκώθηκε το δάχτυλο');
    // χρονόμετρο της σελίδας, μετά από το δικό της (PIESI_MS από το pointerdown): ό,τι ήταν να γίνει έχει γίνει ή ακυρωθεί
    await s.trexe(`return new Promise(r => setTimeout(r, ${PIESI_MS + 100}));`);
    const afi = await s.trexe('return window.__afi;');
    if (afi.fos === '') assert.equal(await fotismena(), '', `σύντομο άγγιγμα (${Math.round(afi.eos - afi.apo)} ms): κανένα πέρασμα, ούτε μετά`);
    else assert.ok(afi.eos - afi.apo >= PIESI_MS - 20, `πέρασμα μόνο σε παρατεταμένο άγγιγμα, όχι σε ${Math.round(afi.eos - afi.apo)} ms`);
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k)), []);
  } finally { await s.kleise(); }
});
