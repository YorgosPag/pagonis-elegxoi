// ΣΥΓ-06, στην αληθινή σελίδα σε Chromium: ο μικρός χάρτης κάτω αριστερά στο 3D. Κουμπί ⇒ η κάτοψη του ορόφου (κομμένα
// στοιχεία σκούρα) με τον δείκτη της κάμερας· κλικ ⇒ ο στόχος εκεί · βέλη ⇒ 1 μ. · Esc ⇒ κλείνει. Στην περιήγηση «μέσα»
// ανοίγει μόνος του και το κλικ σε άλλον χώρο σε πάει εκεί (ύψος ματιού)· στην έξοδο κλείνει.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const KOUMPI = '.v3-xartis-koumpi', KAMVAS = '.v3-xartis-kamvas', PLAISIO = '.v3-xartis-plaisio';
const EIKONIDIO = '.v3-fylla-grammi [data-ergaleio="xartis"]';   // η γραμμή του 3D ανοίγει τον χάρτη· το KOUMPI κρατά την κατάσταση
const q = s => JSON.stringify(s);

const anoixe = async (vasi, epiloges = {}) => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', allagi, ...epiloges });
  await s.perimene(FORTOSE);
  await s.perimene(`document.querySelector(${q(EIKONIDIO)})?.getClientRects().length`);
  await s.trexe(`document.querySelector('#v3').scrollIntoView({ block: 'end' });`);
  return s;
};
// Η κάμερα ηρεμεί: ο στόχος ίδιος πριν και μετά από δύο frames. Το κλικ στον χάρτη κάνει ομαλή μετάβαση
// (ploigisi.orise(…, true))· αν διαβάσουμε τον στόχο ή πατήσουμε βέλος στη μέση της, το βήμα μετριέται από ενδιάμεσο
// σημείο και το τεστ είναι ασταθές. Αναμονή με βάση την κατάσταση της σελίδας, όχι με χρόνο.
const irema = (s, ti) => s.perimene(`await (async () => { const st = () => JSON.stringify(__v3.kamera.katastasi().stoxos), prin = st();
  for (let i = 0; i < 2; i++) await new Promise(r => requestAnimationFrame(r)); return st() === prin; })()`, ti);
const katharh = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));
// σημείο [x, z] του 3D → συντεταγμένες οθόνης στον χάρτη (ίδια αντιστοίχιση με το module)
const seOthoni = (s, P) => s.trexe(`const X = await import('./v3/mikros_xartis.js'), o = __v3.mikrosXartis.katastasi().oria;
  const r = document.querySelector(${q(KAMVAS)}).getBoundingClientRect(), [u, v] = X.seXarti(o, ${P[0]}, ${P[1]});
  return [r.left + u * r.width / o.n, r.top + v * r.height / o.n];`);

test('μικρός χάρτης: κουμπί ⇒ κάτοψη με poche και δείκτη · κλικ ⇒ ο στόχος εκεί · βέλη ⇒ 1 μ. · Esc ⇒ κλείνει', EPILOGES, async () => {
  const s = await anoixe(pseytikiVasi());
  const pontiki = (type, [x, y], extra = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...extra });
  try {
    assert.equal(await s.trexe(`return document.querySelector(${q(PLAISIO)}).hidden;`), true, 'κλειστός από προεπιλογή');
    assert.equal(await s.trexe(`return document.querySelector(${q(KOUMPI)}).getAttribute('aria-label');`), 'Μικρός χάρτης');
    await s.klik(EIKONIDIO);
    await s.perimene(`!document.querySelector(${q(PLAISIO)}).hidden && __v3.mikrosXartis.katastasi().deiktis`, 'ανοιχτός, με δείκτη');
    // η εικόνα: φόντο + σκούρα κομμένα στοιχεία (τοίχος, κολώνα) — όχι άδειο τετράγωνο
    await s.perimene(`(() => { const c = document.querySelector(${q(KAMVAS)}), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let skoura = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 200) skoura++; return skoura > 200; })()`, 'σκούρα κομμένα στοιχεία στον χάρτη');
    const [poso, olo] = await s.trexe(`const c = document.querySelector(${q(KAMVAS)}), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let skoura = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 200) skoura++; return [skoura, d.length / 4];`);
    assert.ok(poso < olo / 2, `όχι όλα σκούρα: ${poso}/${olo}`);
    assert.equal(await s.trexe(`return getComputedStyle(document.querySelector(${q(KAMVAS)})).cursor;`), 'crosshair');

    // κλικ στο σημείο (2, −8) ⇒ ο στόχος εκεί
    const [x, y] = await seOthoni(s, [2, -8]);
    assert.equal(await s.trexe(`return document.elementFromPoint(${x}, ${y})?.className;`), KAMVAS.slice(1), 'ο χάρτης κάτω από τον δείκτη');
    await pontiki('mouseMoved', [x, y]);
    await pontiki('mousePressed', [x, y], { button: 'left', buttons: 1, clickCount: 1 });
    await pontiki('mouseReleased', [x, y], { button: 'left', clickCount: 1 });
    await s.perimene(`(([a, , b]) => Math.abs(a - 2) < 0.3 && Math.abs(b + 8) < 0.3)(__v3.kamera.katastasi().stoxos)`, 'στόχος στο σημείο του κλικ');
    await irema(s, 'η κάμερα ηρέμησε μετά το κλικ');

    // πληκτρολόγιο: βέλος πάνω ⇒ βορράς (−z) 1 μ.
    // ΤΕΣΤ-ΣΤΑΘ-02: το βήμα μετριέται από τον στόχο που διάβασε ο ίδιος ο χειριστής του πλήκτρου (καταγραφή της
    // κλήσης orise), όχι από ένα z0 που διαβάστηκε νωρίτερα: αν η κάμερα κινούνταν ακόμη ελάχιστα, το z0 και το σημείο
    // εκκίνησης του βέλους διέφεραν και ο στόχος «z0 − 1» δεν ερχόταν ποτέ.
    await s.trexe(`document.querySelector(${q(KAMVAS)}).focus();
      const api = __v3.kamera, o = api.orise; window.__orise = []; window.__oriseArxiko = o;
      api.orise = (a, ...r) => { window.__orise.push({ apo: api.katastasi().stoxos, se: a.stoxos }); return o(a, ...r); };`);
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 });
    await s.perimene('window.__orise.length >= 1', 'το βέλος ζήτησε μετακίνηση');
    const { apo, se } = await s.trexe('__v3.kamera.orise = window.__oriseArxiko; return window.__orise[0];');
    assert.equal(await s.trexe('return window.__orise.length;'), 1, 'ένα βέλος = μία μετακίνηση');
    assert.ok(Math.abs(se[0] - apo[0]) < 1e-9 && Math.abs(se[2] - (apo[2] - 1)) < 1e-9, `ένα μέτρο βόρεια (−z): από ${apo} σε ${se}`);
    await s.perimene(`Math.abs(__v3.kamera.katastasi().stoxos[2] - (${se[2]})) < 0.05`, 'η κάμερα έφτασε ένα μέτρο βόρεια');
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await s.perimene(`document.querySelector(${q(PLAISIO)}).hidden`, 'Esc: κλειστός');
    assert.equal(await s.trexe(`return document.activeElement === document.querySelector(${q(EIKONIDIO)});`), true, 'η εστίαση στο κουμπί που τον άνοιξε');
    assert.deepEqual(katharh(s), []);
  } finally { await s.kleise(); }
});

// 390: ο χάρτης δεν σκεπάζει την «Έξοδος»
for (const platos of [1280, 390]) test(`μικρός χάρτης στην περιήγηση «μέσα», ${platos} px: ανοίγει μόνος του · κλικ σε σημείο χώρου ⇒ εκεί, σε ύψος ματιού · έξοδος ⇒ κλείνει`, EPILOGES, async () => {
  const s = await anoixe(pseytikiVasi({ xoroi: true }), { platos });
  const pontiki = (type, [x, y], extra = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...extra });
  try {
    await s.perimene(`document.querySelector('.v3-mesa-anthropaki').getAttribute('aria-disabled') === 'false'`);
    await s.klik('.v3-mesa-anthropaki');
    await s.perimene(`!document.querySelector('.v3-mesa-mesa').hidden`, 'μέσα');
    await s.perimene(`!document.querySelector(${q(PLAISIO)}).hidden && __v3.mikrosXartis.katastasi().deiktis`, 'ο χάρτης άνοιξε μόνος του');
    assert.equal(await s.trexe(`return document.querySelector(${q(KOUMPI)}).getAttribute('aria-pressed');`), 'true');
    assert.ok(await s.trexe(`return document.querySelector(${q(KAMVAS)}).getClientRects().length > 0;`), 'και φαίνεται, χωρίς κλικ στη γραμμή');
    // κλικ στο (3, −2) του χώρου [−4.6, −9.8 … 4.8, −0.2] ⇒ το μάτι εκεί
    const [x, y] = await seOthoni(s, [3, -2]);
    await pontiki('mouseMoved', [x, y]);
    await pontiki('mousePressed', [x, y], { button: 'left', buttons: 1, clickCount: 1 });
    await pontiki('mouseReleased', [x, y], { button: 'left', clickCount: 1 });
    await s.perimene(`(([a, h, b]) => Math.abs(a - 3) < 0.3 && Math.abs(b + 2) < 0.3 && [1.7, 4.7].some(v => Math.abs(h - v) < 0.05))(__v3.kamera.katastasi().thesi)`, 'μάτι στο σημείο, ύψος ματιού');
    assert.equal(await s.trexe(`return !document.querySelector('.v3-mesa-mesa').hidden;`), true, 'ακόμη μέσα');
    await s.klik('.v3-mesa-exodos');
    await s.perimene(`document.querySelector('.v3-mesa-mesa').hidden`);
    await s.perimene(`document.querySelector(${q(PLAISIO)}).hidden`, 'έξοδος: ο χάρτης κλείνει (τον άνοιξε η περιήγηση)');
    assert.deepEqual(katharh(s), []);
  } finally { await s.kleise(); }
});
