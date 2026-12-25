// ΤΟΜ-01 στην αληθινή σελίδα, σε Chromium, με ψεύτικα δεδομένα: πεδία μέτρων, πληκτρολόγηση, αναστροφή, αποθηκευμένη τομή,
// σύνδεσμος, γραμμή τομής στην κάτοψη. Το επίπεδο διαβάζεται από το v3.tomi (ό,τι πάει στην κάρτα γραφικών), όχι από το πεδίο.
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
const MM = 1e-3;

/**
 * Σειρά φόρτωσης στο άνοιγμα από σύνδεσμο: ο αρχικός όροφος (1) και ο όροφος της όψης (2) κατεβαίνουν μαζί, και όποιος τελειώσει
 * πρώτος είναι θέμα χρόνου. Εδώ ορίζεται ρητά, με συνθήκη και όχι με καθυστέρηση, ώστε να ελέγχονται και οι δύο σειρές.
 */
const PYLI = {
  'ο αρχικός όροφος πριν από την όψη': `if (id === '2') await fortoseOrofo('1');`,
  'ο αρχικός όροφος μετά την όψη': `if (id === '1') await new Promise(ok => ev.on('opsi', ok));`,
};
const meSeira = seira => (p, k) => {
  if (p !== '/v3/pyrinas.js') return allagi(p, k);
  const simeio = 'const { u, sha } = await seBytes(await r.fortosi(id));';
  assert.equal(k.split(simeio).length, 2, 'το σημείο φόρτωσης ορόφου του pyrinas.js');
  return k.replace(simeio, `${PYLI[seira]} ${simeio}`);
};

async function anoixe(query = '?provoli=3d', klasiko = true, seira = null) {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query, allagi: seira ? meSeira(seira) : allagi });
  await s.perimene(FORTOSE);
  if (klasiko) await klasiko3D(s);   // V3-ΠΡΟΕΠ-01: Ως εδώ · Επίπεδα · Ορθογραφική, όπως το μετρά το τεστ (όχι σε σύνδεσμο όψης: εκεί νικά ο σύνδεσμος)
  return s;
}
const timi = (s, e) => s.trexe(`return document.querySelector(${JSON.stringify(e)}).value;`);
const krymmeno = (s, e) => s.trexe(`return document.querySelector(${JSON.stringify(e)}).hidden;`);
const keimeno = (s, e) => s.trexe(`return document.querySelector(${JSON.stringify(e)}).textContent;`);
const tomi = s => s.trexe(`return JSON.parse(JSON.stringify(__v3.tomi.katastasi()));`);
/** Πραγματικό πλήκτρο (Enter, βέλη), με ή χωρίς Shift. */
const KOD = { Enter: 13, ArrowUp: 38, ArrowDown: 40 };
async function pliktro(s, key, shift = false) {
  const p = { key, code: key, windowsVirtualKeyCode: KOD[key], modifiers: shift ? 8 : 0 };
  await s.cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...p });
  await s.cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...p });
}
/** Ο χρήστης σβήνει το πεδίο, γράφει και (αν ζητηθεί) πατά Enter. */
async function grapse(s, e, keimeno, enter = true) {
  await s.klik(e);
  await s.trexe(`document.querySelector(${JSON.stringify(e)}).select();`);
  await s.cdp('Input.insertText', { text: keimeno });
  if (enter) await pliktro(s, 'Enter');
}
const syre = (s, e, v) => s.trexe(`const i = document.querySelector(${JSON.stringify(e)}); i.value = ${v}; i.dispatchEvent(new Event('input', {bubbles: true}));`);
const afise = s => s.trexe(`document.activeElement && document.activeElement.blur();`);
const grammes = s => s.trexe(`return [...document.querySelectorAll('#gtomi .tmg')].map(g => { const l = g.querySelector('.tml'), b = l.getBoundingClientRect();
  return { apo: g.classList.contains('tmg-apo'), gramma: g.dataset.tomi, thea: g.dataset.thea, x1: +l.getAttribute('x1'), y1: +l.getAttribute('y1'), x2: +l.getAttribute('x2'), y2: +l.getAttribute('y2'),
    grammata: [...g.querySelectorAll('.tmt')].map(t => t.textContent), veli: g.querySelectorAll('.tmk').length, paxia: g.querySelectorAll('.tmp').length, mikos: Math.max(b.width, b.height) }; });`);
const lathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));
/**
 * Ενέργεια που ξεκινά ομαλή μετάβαση της κάμερας, και αναμονή ώσπου να τελειώσει: η σελίδα στέλνει 'kamera' στο τέλος
 * κάθε μετάβασης (ploigisi.js). Ακούμε ΠΡΙΝ από την ενέργεια. Αντί για σταθερό χρόνο, που σε αργό CI δεν φτάνει (#669).
 */
async function meKinisiKameras(s, energeia) {
  await s.trexe(`window.__kameraTelos = false; __v3.on('kamera', function f() { window.__kameraTelos = true; __v3.off('kamera', f); });`);
  await energeia();
  await s.perimene('window.__kameraTelos', 'τέλος της μετάβασης της κάμερας');
}
const konta = (a, b, an = MM) => Math.abs(a - b) < an;

test('ΤΟΜ-01 πεδία: τιμή σε μέτρα = επίπεδο (1 mm), πληκτρολόγηση = σύρσιμο, βέλη ±0,01 / ±0,10, εκτός ορίων → μήνυμα', EPILOGES, async () => {
  const s = await anoixe();
  try {
    // οριζόντια: ΤΟΜ-ΜΑΧ-01 (εισιτήριο 721) στο άνοιγμα ΔΕΝ κόβει (κανένα επίπεδο) και τα πεδία / slider δείχνουν το ανώτατο του
    // κτιρίου (+6,00: πάνω από τον 2ο όροφο)· από τη στάθμη ΚΑΙ απόλυτο
    assert.deepEqual([await krymmeno(s, '#v3hsl'), await krymmeno(s, '#v3sl'), await krymmeno(s, '#v3ops')], [false, true, false]);
    assert.deepEqual([await timi(s, '#v3hrel'), await timi(s, '#v3habs'), await timi(s, '#v3hpos')], ['+6,00', '+6,00', '1000']);
    assert.deepEqual([(await tomi(s)).epipeda, await s.trexe('return __v3.eswteriko.renderer.clippingPlanes.length;')], [[], 0], 'arxiki: κανένα clipping plane');
    // εισιτήριο 731: στο arxiki το κουμπί «Οριζόντια» ΜΗ πατημένο, πρόταση ονόματος «Όψη» (η όψη αποθηκεύεται χωρίς τομή),
    // και το πλήκτρο \ δεν αλλάζει σιωπηλά την αναστροφή της οριζόντιας
    const patimeno = () => s.trexe(`return document.querySelector('#v3cuts [data-c=h]').getAttribute('aria-pressed');`);
    assert.deepEqual([await patimeno(), await s.trexe(`return document.querySelector('#v3opname').placeholder;`)], ['false', 'Όψη']);
    await afise(s); await s.pliktro('\\');
    assert.deepEqual([(await tomi(s)).anapodiOrizontias, (await tomi(s)).epipeda], [false, []], 'arxiki: το \\ δεν κάνει τίποτα');
    // ΕΝΑ κλικ κόβει στο +1,00 του ορόφου (τέλος το arxiki)· από εδώ η οριζόντια = epipeda[0]
    await s.klik('#v3cuts [data-c=h]');
    assert.equal(await patimeno(), 'true', 'μετά το κλικ: πατημένο και κόβει');
    assert.deepEqual([await timi(s, '#v3hrel'), await timi(s, '#v3habs')], ['+1,00', '+1,00']);
    assert.ok(konta((await tomi(s)).epipeda[0].location[1], 1));

    // κατακόρυφη x: πεδίο στο σύστημα του έργου
    await s.klik('#v3cuts [data-c=x]');
    assert.deepEqual([await krymmeno(s, '#v3sl'), await krymmeno(s, '#v3num'), await keimeno(s, '#v3ax'), await timi(s, '#v3num')], [false, false, 'x =', '0,00']);
    await grapse(s, '#v3num', '3,25');
    let k = await tomi(s);
    assert.ok(konta(k.epipeda[1].location[0], 3.25), 'πληκτρολόγηση + Enter → το επίπεδο');
    assert.deepEqual([await timi(s, '#v3num'), await timi(s, '#v3pos')], ['3,25', '825'], 'και το slider ακολουθεί');
    assert.equal(await krymmeno(s, '#v3tmsg'), true);

    // σύρσιμο: το πεδίο ζωντανά, δύο δεκαδικά, ίσο με το επίπεδο
    for (const v of [0, 137, 300, 999, 1000]) {
      await syre(s, '#v3pos', v); k = await tomi(s);
      const pedio = await timi(s, '#v3num');
      assert.match(pedio, /^−?\d+,\d\d$/);
      assert.ok(konta(k.epipeda[1].location[0], +pedio.replace('−', '-').replace(',', '.')), `slider ${v}: πεδίο ${pedio} ≠ επίπεδο ${k.epipeda[1].location[0]}`);
      assert.equal(await timi(s, '#v3pos'), String(v), 'το slider που σέρνεται δεν ξαναγράφεται');
    }
    // πληκτρολόγηση της ίδιας τιμής = ίδιο επίπεδο με το σύρσιμο
    await syre(s, '#v3pos', 637); const syrmeno = (await tomi(s)).epipeda[1].location[0];
    assert.equal(await timi(s, '#v3num'), '1,37');
    await syre(s, '#v3pos', 100);
    await grapse(s, '#v3num', '1.37');
    assert.ok(konta((await tomi(s)).epipeda[1].location[0], syrmeno));

    // βέλη ±0,01, Shift + βέλη ±0,10· τα ψηφία του πεδίου δεν αλλάζουν όροφο
    await pliktro(s, 'ArrowUp');
    assert.equal(await timi(s, '#v3num'), '1,38');
    await pliktro(s, 'ArrowDown', true);
    assert.equal(await timi(s, '#v3num'), '1,28');
    await pliktro(s, 'ArrowDown'); await pliktro(s, 'ArrowUp', true);
    assert.equal(await timi(s, '#v3num'), '1,37');
    assert.ok(konta((await tomi(s)).epipeda[1].location[0], 1.37));
    await s.klik('#v3num'); await s.trexe(`document.querySelector('#v3num').select();`);
    await s.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: '2', code: 'Digit2', text: '2', windowsVirtualKeyCode: 50 });   // πραγματικό πλήκτρο: φτάνει ως keydown
    await s.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: '2', code: 'Digit2', windowsVirtualKeyCode: 50 });
    assert.equal(await timi(s, '#v3num'), '2');
    await pliktro(s, 'Enter');
    assert.equal(await s.trexe(`return document.querySelector('#floors [data-f="1"]').getAttribute('aria-pressed');`), 'true', 'το «2» γράφτηκε στο πεδίο, δεν άλλαξε όροφο');
    assert.equal(await timi(s, '#v3num'), '2,00');

    // εκτός ορίων / όχι αριθμός → μήνυμα, η τομή μένει, το πεδίο σημαδεύεται· με το blur επιστρέφει η αληθινή τιμή
    for (const [gr, minima] of [['7,5', /Εκτός ορίων: 7,50 μ\..*από −5,00 έως 5,00 μ\./], ['-5,01', /Εκτός ορίων: −5,01 μ\./], ['abc', /Γράψε αριθμό/]]) {
      await grapse(s, '#v3num', gr);
      assert.equal(await krymmeno(s, '#v3tmsg'), false, gr);
      assert.match(await keimeno(s, '#v3tmsg'), minima);
      assert.equal(await s.trexe(`return document.querySelector('#v3num').getAttribute('aria-invalid');`), 'true');
      assert.ok(konta((await tomi(s)).epipeda[1].location[0], 2), `${gr}: η τομή δεν κουνήθηκε`);
      assert.equal(await timi(s, '#v3num'), gr, 'ό,τι έγραψε ο χρήστης μένει για διόρθωση');
    }
    await afise(s);
    assert.deepEqual([await timi(s, '#v3num'), await krymmeno(s, '#v3tmsg')], ['2,00', true]);
    await grapse(s, '#v3num', '5');   // το ίδιο το όριο είναι μέσα
    assert.ok(konta((await tomi(s)).epipeda[1].location[0], 5));
    await pliktro(s, 'ArrowUp');
    assert.match(await keimeno(s, '#v3tmsg'), /Εκτός ορίων: 5,01 μ\./, 'και το βέλος δεν περνά το όριο σιωπηλά');
    await grapse(s, '#v3num', '2');

    // οριζόντια: από τη στάθμη και απόλυτο· στον 2ο όροφο (στάθμη +3,00) το απόλυτο ακολουθεί
    await grapse(s, '#v3hrel', '1,2');
    assert.deepEqual([await timi(s, '#v3hrel'), await timi(s, '#v3habs')], ['+1,20', '+1,20']);
    assert.ok(konta((await tomi(s)).epipeda[0].location[1], 1.2));
    await afise(s);
    await s.klik('#floors [data-f="2"]');
    await s.perimene(`__v3.trexonOrofos === '2' && __v3.oratoiOrofoi().length === 2 && document.querySelector('#v3habs').value === '+4,20'`);
    assert.equal(await timi(s, '#v3hrel'), '+1,20');
    assert.ok(konta((await tomi(s)).epipeda[0].location[1], 4.2));
    await grapse(s, '#v3habs', '5');
    assert.deepEqual([await timi(s, '#v3hrel'), await timi(s, '#v3habs')], ['+2,00', '+5,00']);
    assert.ok(konta((await tomi(s)).epipeda[0].location[1], 5));
    await pliktro(s, 'ArrowUp', true);
    assert.deepEqual([await timi(s, '#v3hrel'), await timi(s, '#v3habs')], ['+2,10', '+5,10']);
    await grapse(s, '#v3habs', '7');
    assert.match(await keimeno(s, '#v3tmsg'), /Εκτός ορίων: \+7,00 μ\..*από \+3,00 έως \+6,00 μ\./);
    assert.ok(konta((await tomi(s)).epipeda[0].location[1], 5.1));
    await afise(s);
    await syre(s, '#v3hpos', 500);
    assert.deepEqual([await timi(s, '#v3hrel'), await timi(s, '#v3habs')], ['+1,50', '+4,50']);
    assert.ok(konta((await tomi(s)).epipeda[0].location[1], 4.5));

    // ετικέτες: η ίδια τιμή· η κατακόρυφη πάνω στο επίπεδο, το ύψος της οριζόντιας (ΚΑΤ-ΕΡΓ-01) ένδειξη DOM κάτω αριστερά
    k = await tomi(s);
    assert.deepEqual(k.etiketes.map(e => e.keimeno), ['+1,50 μ. (απόλυτο +4,50)', 'x = 2,00 μ.']);
    assert.ok(k.etiketes[0].thesi === null && k.etiketes[0].gonia === 'kato-aristera' && konta(k.etiketes[1].thesi[0], 2));
    assert.equal(await keimeno(s, '.v3-tomi-ypsos'), '+1,50 μ. (απόλυτο +4,50)');
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('ΤΟΜ-01 αναστροφή (κουμπί + πλήκτρο \\) και γραμμή τομής στην κάτοψη: θέση, βέλη θέασης, γράμμα, μαζί με το 3D', EPILOGES, async () => {
  const s = await anoixe('?provoli=dipla');
  try {
    await s.trexe('__v3.tomi.orise({ orizontia: true, ypsos: null });');   // ΤΟΜ-ΜΑΧ-01: ρητά η τομή του ορόφου (+1,00)
    assert.deepEqual(await grammes(s), [], 'χωρίς κατακόρυφη τομή, καμία γραμμή');
    await s.klik('#v3cuts [data-c=x]');
    await grapse(s, '#v3num', '2');
    await afise(s);
    let k = await tomi(s), g = await grammes(s);
    assert.deepEqual(k.epipeda[1].direction, [-1, 0, 0], 'κρύβει x < 2: μένει το x ≥ 2');
    assert.equal(g.length, 1);
    // SVG της κάτοψης: (x, −y)· η γραμμή από άκρη σε άκρη της κάτοψης (y 0…10) με 0,60 περιθώριο, στο x της τομής
    assert.deepEqual([g[0].x1, g[0].x2, g[0].y1, g[0].y2], [2, 2, 0.6, -10.6]);
    assert.deepEqual([g[0].apo, g[0].gramma, g[0].grammata, g[0].veli, g[0].paxia, g[0].thea], [false, 'Α', ['Α', 'Α'], 2, 2, '1,0'], 'βέλη προς ό,τι μένει (+x), γράμμα στα δύο άκρα');
    assert.ok(g[0].mikos > 100, 'η γραμμή φαίνεται στην οθόνη');
    // η γραμμή πέφτει ακριβώς εκεί που είναι το x = 2 της κάτοψης στην οθόνη
    const [sx, lx] = await s.trexe(`const m = document.querySelector('#g').getScreenCTM(), q = new DOMPoint(2, -5).matrixTransform(m), b = document.querySelector('#gtomi .tml').getBoundingClientRect(); return [q.x, b.left + b.width / 2];`);
    assert.ok(Math.abs(sx - lx) < 1.5, `η γραμμή στο ${lx}, το x = 2 της κάτοψης στο ${sx}`);

    // αναστροφή με το κουμπί: ίδια θέση, άλλη πλευρά, τα βέλη γυρίζουν
    await s.klik('#v3flip');
    k = await tomi(s); g = await grammes(s);
    assert.deepEqual([k.epipeda[1].direction, k.anapodi, g[0].thea, g[0].x1], [[1, 0, 0], true, '-1,0', 2]);
    assert.ok(konta(k.epipeda[1].location[0], 2));
    // με το πλήκτρο \
    await afise(s); await s.pliktro('\\');
    k = await tomi(s);
    assert.deepEqual([k.epipeda[1].direction, k.anapodi, (await grammes(s))[0].thea], [[-1, 0, 0], false, '1,0']);
    // μέσα σε πεδίο, το \ δεν γυρίζει την τομή
    await s.klik('#v3opname'); await s.pliktro('\\');
    assert.equal((await tomi(s)).anapodi, false);
    await s.trexe(`document.querySelector('#v3opname').value = '';`); await afise(s);

    // μετακινείται μαζί με το 3D (σύρσιμο), και σε άξονα y
    await syre(s, '#v3pos', 250);
    g = await grammes(s);
    assert.deepEqual([g[0].x1, g[0].x2], [-2.5, -2.5]);
    await s.klik('#v3cuts [data-c=y]');
    await grapse(s, '#v3num', '3,25'); await afise(s);
    k = await tomi(s); g = await grammes(s);
    assert.ok(konta(k.epipeda[1].location[2], -3.25), 'y της κάτοψης = −z του 3D');
    assert.deepEqual([g[0].y1, g[0].y2, g[0].x1, g[0].x2], [-3.25, -3.25, -5.6, 5.6]);
    const menei = -k.epipeda[1].direction[2];           // z του 3D προς ό,τι μένει
    assert.equal(g[0].thea, `0,${menei > 0 ? 1 : -1}`, 'βέλη προς ό,τι μένει (svg y = z του 3D)');

    // οριζόντια: κουμπί ⇅, και το \ όταν δεν υπάρχει κατακόρυφη
    await s.klik('#v3cuts [data-c=y]');
    assert.deepEqual(await grammes(s), []);
    assert.deepEqual((await tomi(s)).epipeda[0].direction, [0, 1, 0]);
    await s.klik('#v3hflip');
    assert.deepEqual((await tomi(s)).epipeda[0].direction, [0, -1, 0]);
    await afise(s); await s.pliktro('\\');
    k = await tomi(s);
    assert.deepEqual([k.epipeda[0].direction, k.anapodiOrizontias], [[0, 1, 0], false]);
    assert.ok(konta(k.epipeda[0].location[1], 1));

    // μόνο κάτοψη: δεν υπάρχει 3D στην οθόνη, άρα ούτε γραμμή· και το \ δεν κάνει τίποτα
    await s.klik('#v3cuts [data-c=x]');
    assert.equal((await grammes(s)).length, 1);
    await s.klik('#prov [data-p=katopsi]');
    assert.deepEqual(await grammes(s), []);
    await s.pliktro('\\');
    assert.equal((await tomi(s)).anapodi, false);
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

/** Ό,τι πρέπει να ξαναβρεθεί ίδιο: τομή, κάμερα, ορατότητα, όροφος, λειτουργία. */
// Κρυμμένα: μετρούν οι όροφοι που φαίνονται. Σε όροφο εκτός λειτουργίας («Μόνο» 2ος ⇒ ο 1ος) το κανάλι «κρυφό» εξαρτάται από το αν
// φόρτωσε πριν ή μετά το άνοιγμα της όψης (oratotita.js: orise / anaFortosi), άρα δεν ανήκει στο «ίδια όψη».
const OPSI = `(() => { const t = __v3.tomi.katastasi(), k = __v3.kamera.katastasi(), o = __v3.oratotita.katastasi(),
    kryfa = __v3.oratoiOrofoi().flatMap(f => __v3.stoixeia(f).map((_, id) => __v3.oratotita.komvos({ orofos: f, id }))).filter(x => x === 'false').length;
  return JSON.parse(JSON.stringify({ epipeda: t.epipeda, tomi: [t.orizontia, t.anapodiOrizontias, t.katheti, t.anapodi, t.metra && t.metra.timi, t.ypsos && t.ypsos.sxetiko],
    kamera: [k.provoli, ...k.thesi, ...k.kateythynsi, ...k.pano, k.ypsos], oratotita: [o.visibility.default_visibility, o.visibility.exceptions.map(e => e.ifc_guid).sort(), kryfa], orofos: __v3.trexonOrofos, leitourgia: __v3.leitourgia,
    koumpia: [...document.querySelectorAll('#v3modes [aria-pressed=true], #v3cuts [aria-pressed=true], #floors [aria-pressed=true]')].map(b => b.dataset.m || b.dataset.c || b.dataset.f) })); })()`;
/** Αναμονή ώσπου η κάμερα να είναι η κάμερα της όψης A (ίδια σύγκριση με το idiaOpsi). */
const kameraOpsis = (s, A) => s.perimene(`(() => { const k = __v3.kamera.katastasi(), a = ${JSON.stringify(A.kamera)}, b = [k.provoli, ...k.thesi, ...k.kateythynsi, ...k.pano, k.ypsos];
  return b[0] === a[0] && b.slice(1).every((v, i) => Math.abs(v - a[i + 1]) < 1e-3); })()`, 'η κάμερα έφτασε στην κάμερα της όψης');
function idiaOpsi(a, b, ti) {
  assert.deepEqual({ ...a, kamera: null }, { ...b, kamera: null }, ti);
  assert.equal(a.kamera[0], b.kamera[0], `${ti}: προβολή κάμερας`);
  a.kamera.slice(1).forEach((v, i) => assert.ok(Math.abs(v - b.kamera[i + 1]) < 1e-3, `${ti}: κάμερα [${i}] ${v} ≠ ${b.kamera[i + 1]}`));
}

test('ΤΟΜ-01 αποθηκευμένη τομή: όνομα → ένα κλικ = ίδια τομή, ίδια κάμερα, ίδια ορατότητα· σύνδεσμος σε άλλον browser· διαγραφή', EPILOGES, async () => {
  const s = await anoixe('?provoli=dipla');
  let href;
  try {
    await s.trexe(`Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { window.__clip = t; return Promise.resolve(); } } });`);
    // μια όψη που δεν είναι η προεπιλογή σε τίποτα: όροφος 2, «Μόνο», τομή y ανάποδη, ύψος +1,20, κρυμμένο στοιχείο, κάμερα από πάνω
    await s.klik('#floors [data-f="2"]');
    await s.perimene(`__v3.trexonOrofos === '2' && __v3.oratoiOrofoi().length === 2 && __v3.stoixeia('2').length > 1`, 'φορτώθηκε ο όροφος 2');
    await s.klik('#v3modes [data-m=one]');
    await s.klik('#v3cuts [data-c=y]');
    await grapse(s, '#v3num', '3,25'); await s.klik('#v3flip');
    await grapse(s, '#v3hrel', '1,2'); await afise(s);
    const gid = await s.trexe(`const gid = __v3.stoixeia('2')[1].gid; if (!gid) throw new Error('στοιχείο χωρίς gid'); __v3.oratotita.vale({ orofos: '2', id: 1 }, false); return gid;`);
    const orato = ([proepilogi, exairesi], g) => proepilogi !== exairesi.includes(g), allo = await s.trexe(`return __v3.stoixeia('2')[0].gid;`);
    await meKinisiKameras(s, () => s.klik('#v3top'));
    const A = await s.trexe(`return ${OPSI};`);
    assert.deepEqual(A.tomi, [true, false, 'y', true, 3.25, 1.2]);
    assert.deepEqual([orato(A.oratotita, gid), orato(A.oratotita, allo)], [false, true], 'ένα κρυμμένο στοιχείο του ορόφου');

    // το όνομα προτείνεται (γράμμα κατά ISO 128-3)· αποθήκευση με το κουμπί
    assert.equal(await s.trexe(`return document.querySelector('#v3opname').placeholder;`), 'Τομή Α-Α @ y 3,25');
    await s.klik('#v3opsave');
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#v3oplist [data-o]')].map(b => b.textContent);`), ['Τομή Α-Α @ y 3,25']);
    const apothiki = await s.trexe(`const k = Object.keys(localStorage).filter(k => k.endsWith(':opseis')); return k.length === 1 ? JSON.parse(localStorage.getItem(k[0])) : k;`);
    assert.equal(apothiki.length, 1);
    // μεταφέρσιμα δεδομένα (ΤΟΜ-02): επίπεδο, όρια, όνομα, όροφος — και όψη BCF 3.0
    assert.deepEqual([apothiki[0].v, apothiki[0].onoma, apothiki[0].gramma, apothiki[0].orofos, apothiki[0].leitourgia], [1, 'Τομή Α-Α @ y 3,25', 'Α', '2', 'one']);
    assert.deepEqual(apothiki[0].tomi, { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: 'y', metra: 3.25, anapodi: true, kouti: null });
    assert.deepEqual(apothiki[0].oria, { min: [-5, 3, -10], max: [5, 6, 0] });
    assert.equal(apothiki[0].bcf.clipping_planes.length, 2);
    const vis = apothiki[0].bcf.components.visibility;
    assert.ok(apothiki[0].bcf.orthogonal_camera);
    assert.deepEqual([orato([vis.default_visibility, vis.exceptions.map(e => e.ifc_guid)], gid), orato([vis.default_visibility, vis.exceptions.map(e => e.ifc_guid)], allo)], [false, true]);
    assert.equal((await grammes(s)).length, 1, 'η ενεργή τομή είναι η αποθηκευμένη: μία γραμμή, όχι δύο');
    assert.equal((await grammes(s))[0].gramma, 'Α');

    // όλα αλλάζουν…
    await s.klik('#v3cuts [data-c=x]'); await s.klik('#v3cuts [data-c=h]');
    await s.klik('#v3modes [data-m=upto]');
    await s.trexe(`__v3.oratotita.vale({}, true);`);
    await meKinisiKameras(s, () => s.klik('#v3iso'));
    let g = await grammes(s);
    assert.deepEqual(g.map(x => [x.apo, x.gramma]), [[true, 'Α'], [false, 'Β']], 'η αποθηκευμένη μένει αχνή στον όροφό της· η νέα τομή παίρνει το επόμενο γράμμα');
    await s.klik('#floors [data-f="1"]');
    await s.perimene(`__v3.trexonOrofos === '1'`);
    assert.deepEqual((await grammes(s)).map(x => [x.apo, x.gramma]), [[false, 'Β']], 'σε άλλον όροφο η αποθηκευμένη δεν σχεδιάζεται');
    assert.notDeepEqual((await s.trexe(`return ${OPSI};`)).epipeda, A.epipeda);
    // …και ΕΝΑ κλικ τα φέρνει πίσω
    await meKinisiKameras(s, () => s.klik('#v3oplist [data-o="0"]'));   // όροφος, τομή, ορατότητα, και ΜΕΤΑ η κάμερα (opseis.js)
    await s.perimene(`__v3.trexonOrofos === '2' && __v3.tomi.katastasi().katheti === 'y'`);
    await kameraOpsis(s, A).catch(() => {});   // αν η αλλαγή ορόφου έκανε δική της μετάβαση πριν· αλλιώς το idiaOpsi λέει πού διαφέρει
    idiaOpsi(await s.trexe(`return ${OPSI};`), A, 'άνοιγμα με ένα κλικ');
    assert.deepEqual([await timi(s, '#v3num'), await timi(s, '#v3hrel'), await timi(s, '#v3habs')], ['3,25', '+1,20', '+4,20']);

    // η αποθηκευμένη μένει αχνή στην κάτοψη όταν η ενεργή φύγει από πάνω της, και η νέα παίρνει το επόμενο γράμμα
    await grapse(s, '#v3num', '6'); await afise(s);
    g = await grammes(s);
    assert.deepEqual(g.map(x => [x.apo, x.gramma, x.y1]), [[true, 'Α', -3.25], [false, 'Β', -6]]);
    await s.klik('#v3opsave');
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#v3oplist [data-o]')].map(b => b.textContent);`), ['Τομή Α-Α @ y 3,25', 'Τομή Β-Β @ y 6,00']);
    // δικό του όνομα, με Enter· ίδιο όνομα = αντικατάσταση
    await s.klik('#v3cuts [data-c=y]');
    for (let i = 0; i < 2; i++) { await grapse(s, '#v3opname', 'Κάτοψη <b>ελέγχου</b>', false); await pliktro(s, 'Enter'); }
    assert.deepEqual(await s.trexe(`return [...document.querySelectorAll('#v3oplist [data-o]')].map(b => b.textContent);`), ['Τομή Α-Α @ y 3,25', 'Τομή Β-Β @ y 6,00', 'Κάτοψη <b>ελέγχου</b>']);
    assert.equal(await s.trexe(`return document.querySelectorAll('#v3oplist [data-o] *').length;`), 0, 'το όνομα γράφεται ως κείμενο, όχι ως HTML');

    // σύνδεσμος
    await s.klik('#v3oplist [data-ln="0"]');
    await s.perimene(`window.__clip`);
    href = await s.trexe(`return window.__clip;`);
    assert.match(await keimeno(s, '#v3tmsg'), /Ο σύνδεσμος αντιγράφηκε.*μόνο σε όποιον έχει συνδεθεί/);
    // διαγραφή
    await s.klik('#v3oplist [data-x="1"]'); await s.klik('#v3oplist [data-x="1"]');
    assert.deepEqual(await s.trexe(`const k = Object.keys(localStorage).find(k => k.endsWith(':opseis')); return JSON.parse(localStorage.getItem(k)).map(o => o.onoma);`), ['Τομή Α-Α @ y 3,25']);
    assert.deepEqual(lathi(s), []);

    // άλλος browser (άδεια τοπική αποθήκη): ο σύνδεσμος ανοίγει την ίδια τομή, κάμερα, ορατότητα, όροφο
    const u = new URL(href);
    assert.deepEqual([u.searchParams.get('provoli'), /^[A-Za-z0-9_-]+$/.test(u.searchParams.get('opsi'))], ['dipla', true]);
    for (const seira of Object.keys(PYLI)) {
      const s2 = await anoixe(u.search, false, seira);
      try {
        await s2.perimene(`__v3.trexonOrofos === '2' && __v3.tomi.katastasi().katheti === 'y' && __v3.oratoiOrofoi().includes('2') && __v3.stoixeia('1').length`, `φορτώθηκαν και οι δύο όροφοι (${seira})`);
        // η όψη άνοιξε με τη φόρτωση (το 'kamera' μπορεί να ήρθε πριν ακούσουμε): περιμένουμε να φτάσει η κάμερα στην κάμερα της Α·
        // αν δεν φτάσει ποτέ, το idiaOpsi παρακάτω λέει πού διαφέρει
        await kameraOpsis(s2, A).catch(() => {});
        assert.equal(await s2.trexe(`return document.querySelectorAll('#v3oplist [data-o]').length;`), 0, 'τίποτα αποθηκευμένο εδώ: όλα ήρθαν από τον σύνδεσμο');
        idiaOpsi(await s2.trexe(`return ${OPSI};`), A, `άνοιγμα από σύνδεσμο, ${seira}`);
        assert.deepEqual(lathi(s2), []);
      } finally { await s2.kleise(); }
    }
  } finally { await s.kleise(); }
});

test('ΤΟΜ-01 σύνδεσμος που δεν διαβάζεται → μήνυμα, και η σελίδα δουλεύει κανονικά', EPILOGES, async () => {
  const s = await anoixe('?provoli=3d&opsi=eyJ2IjoxfQ');
  try {
    assert.equal(await keimeno(s, '#v3tmsg'), 'Ο σύνδεσμος της όψης δεν διαβάζεται.');
    assert.deepEqual([await timi(s, '#v3hrel'), await s.trexe(`return __v3.trexonOrofos;`)], ['+6,00', '1'], 'ΤΟΜ-ΜΑΧ-01: όπως στο πρώτο άνοιγμα');
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});
