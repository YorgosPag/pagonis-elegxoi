// ΜΕΛ-ΕΠΙΛ-02 στην ΑΛΗΘΙΝΗ σελίδα μελέτης (public/meleti.html), σε Chromium με πραγματικό ποντίκι: το έπιπλο της μελέτης
// προεπισημαίνεται, επιλέγεται, φεύγει με Escape και απομονώνεται όπως κάθε στοιχείο του IFC· πίσω από τοίχο δεν επιλέγεται.
// Συνθετική μελέτη και συνθετικό μοντέλο (κουτιά).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { anoixeMeleti, EKTHESE_V3, EPILOGES } from './selida_meleti_ypodoxi.mjs';

const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const MELETI = {
  paragogi: { plaisio: { x0: -14.6, y0: -19.8, ana_metro: 100, stathmi: 3 } },   // σημείο (1000, 2000) της μελέτης = (−4,6, ·, −0,2)
  epipla: [{ kwd: 'Ε1', n: 'ΤΡΑΠΕΖΙ', perigrafh: 'Τραπέζι', xwros: 'Σ', tag: [], p: R(1100, 2100, 1220, 2180), y0: 0, y1: 75 }],
};
const yp = ms => new Promise(r => setTimeout(r, ms));

test('3D μελέτης: έπιπλο = ίδια επιλογή με το IFC (πέρασμα, κλικ, Escape, τοίχος μπροστά, απομόνωση)', EPILOGES, async () => {
  const s = await anoixeMeleti(1700, MELETI, EKTHESE_V3);
  const pontiki = (type, [x, y], extra = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const klik = async p => { for (const [t, e] of [['mouseMoved', {}], ['mousePressed', { button: 'left', buttons: 1, clickCount: 1 }], ['mouseReleased', { button: 'left', clickCount: 1 }]]) await pontiki(t, p, e); await yp(100); };
  const kamera = (thesi, stoxos) => s.trexe(`__v3.kamera.orise(${JSON.stringify({ provoli: 'prooptiki', thesi, stoxos })}, false); await new Promise(r => setTimeout(r, 300));`);
  /** Το πρώτο από τα σημεία του κόσμου που δεν το σκεπάζει πάνελ της σελίδας → θέση στην οθόνη. */
  const stinOthoni = async simeia => {
    const p = await s.trexe(`const { camera, renderer } = __v3.eswteriko, c = renderer.domElement, b = c.getBoundingClientRect(); camera.updateMatrixWorld();
      return ${JSON.stringify(simeia)}.map(q => { const v = camera.position.clone().set(...q).project(camera); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; })
        .find(([x, y]) => document.elementFromPoint(x, y) === c) ?? null;`);
    assert.ok(p, 'ελεύθερο σημείο του 3D');
    return p;
  };
  /** Χρώμα του 3D σε σημείο της οθόνης, από το στιγμιότυπο του viewer. */
  const xroma = ([x, y]) => s.trexe(`const b = __v3.eswteriko.renderer.domElement.getBoundingClientRect(), im = new Image(); im.src = await __v3.stigmiotypo('image/png'); await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    return [...g.getImageData((${x} - b.left) / b.width * im.width, (${y} - b.top) / b.height * im.height, 1, 1).data].slice(0, 3);`);
  const epilegmena = () => s.trexe(`return __v3.epilogi.epilegmena().map(k => __v3.stoixeia(k.orofos)[k.id].n).join();`);
  const kanali = k => s.trexe(`const r = __v3.eswteriko.rec('meleti'); return r.feats.flatMap((f, i) => (r.kat.get(i, ${k}) ? [f.n] : [])).join();`);
  const allaxe = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))) > 15;
  const TRAPEZI = 'Ε1 — Τραπέζι', PANO = [-3, 3.76, -1.6];
  const plegma = f => [0.1, 0.3, 0.5, 0.7, 0.9].flatMap(a => [0.1, 0.3, 0.5, 0.7, 0.9].map(b => f(a, b)));
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('meleti').length`, 'οι στρώσεις μπήκαν στην κοινή επιλογή');
    await kamera([-3, 5.5, 2.5], PANO);
    const p = await stinOthoni(plegma((a, b) => [-3.6 + 1.2 * a, 3.76, -1.2 - 0.8 * b])), prin = await xroma(p);

    // 1. πέρασμα: φωτίζεται και λέει κωδικό, είδος, διαστάσεις· φεύγοντας σβήνει
    await pontiki('mouseMoved', p);
    await s.perimene(`[...document.querySelectorAll('.v3-perasma-info')].some(e => !e.hidden && e.textContent.includes('Ε1 — Τραπέζι') && e.textContent.includes('120 × 80 × 75 εκ.'))`, 'η υπόδειξη του επίπλου');
    assert.equal(await kanali(2), TRAPEZI);
    assert.ok(allaxe(await xroma(p), prin), 'το έπιπλο φωτίζεται στο πέρασμα');
    await pontiki('mouseMoved', [2, 2]);
    await s.perimene(`!__v3.eswteriko.rec('meleti').kat.plithosMe(2)`, 'ο φωτισμός σβήνει όταν φύγει ο δείκτης');
    assert.ok(!allaxe(await xroma(p), prin), 'το χρώμα επανέρχεται');

    // 2. κλικ: μπαίνει στην επιλογή, αλλάζει χρώμα, η στήλη της σελίδας δείχνει τα στοιχεία του· Escape: φεύγει
    await klik(p);
    assert.equal(await epilegmena(), TRAPEZI);
    assert.ok(allaxe(await xroma(p), prin), 'το επιλεγμένο ξεχωρίζει');
    assert.match(await s.trexe(`return document.getElementById('ih').textContent;`), /^Ε1 — Τραπέζι/);
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await s.perimene(`!__v3.epilogi.epilegmena().length`, 'Escape: καμία επιλογή');

    // 3. απομόνωση: το παράθυρο δείχνει μόνο αυτό· «Μόνο αυτό» κρύβει και τα υπόλοιπα της μελέτης και το IFC
    await klik(p);
    assert.equal(await s.trexe(`const n = __v3.apomonose(); __v3.apomonosi().kleise(); return n;`), 1);
    await s.trexe(`__v3.epilogi.monoAuto();`);
    assert.equal(await s.trexe(`const e = __v3.eswteriko; return [...e.FL.values(), e.rec('meleti')].flatMap(r => r.feats.filter((f, i) => !r.kat.get(i, 0)).map(f => f.n)).join();`), TRAPEZI);
    await s.trexe(`__v3.epilogi.deixeOla(); __v3.epilogi.katharise();`);

    // 4. ο τοίχος μπροστά από το τραπέζι: το κλικ παίρνει τον τοίχο
    await kamera([-9, 3.5, -1.6], [-3, 3.5, -1.6]);
    await klik(await stinOthoni(plegma((a, b) => [-3.6, 3.05 + 0.65 * a, -1.2 - 0.8 * b])));
    assert.equal(await epilegmena(), 'ΤΟΙΧΟΣ_2_2');
  } finally { await s.kleise(); }
});
