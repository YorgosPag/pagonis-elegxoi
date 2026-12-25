// 3D-ΜΕΣΑ-01 (#44), φάση 2, στην αληθινή σελίδα σε Chromium: το ανθρωπάκι κάτω δεξιά στο 3D. Χωρίς χώρους (IfcSpace) ανενεργό
// με tooltip· με χώρους: σύρσιμο πάνω στο 3D ⇒ μέσα, σε ύψος ματιού· «Έξοδος» ⇒ πίσω· κλικ ⇒ ο μεγαλύτερος χώρος· Esc ⇒ έξω.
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
const LAVI = '.v3-mesa-anthropaki', MESA = '.v3-mesa-mesa';

const anoixe = async vasi => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, query: '?provoli=3d', allagi });
  await s.perimene(FORTOSE);
  await s.perimene(`document.querySelector(${JSON.stringify(LAVI)})`);
  return s;
};
const katharh = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

test('ανθρωπάκι χωρίς χώρους: ορατό, ανενεργό, tooltip που λέει γιατί· το κλικ δεν μπαίνει πουθενά', EPILOGES, async () => {
  const s = await anoixe(pseytikiVasi());
  try {
    const [ad, tit, orato] = await s.trexe(`const b = document.querySelector(${JSON.stringify(LAVI)}); return [b.getAttribute('aria-disabled'), b.dataset.perigrafi, !b.hidden && b.offsetParent !== null];`);
    assert.deepEqual([ad, orato], ['true', true]);
    assert.match(tit, /IfcSpace/);
    const prin = await s.trexe('return __v3.kamera.katastasi().provoli;');
    await s.klik(LAVI);
    assert.equal(await s.trexe(`return document.querySelector(${JSON.stringify(MESA)}).hidden;`), true);
    assert.equal(await s.trexe('return __v3.kamera.katastasi().provoli;'), prin);
    assert.deepEqual(katharh(s), []);
  } finally { await s.kleise(); }
});

test('ανθρωπάκι με χώρους: σύρσιμο ⇒ μέσα · «Έξοδος» ⇒ πίσω · κλικ ⇒ μεγαλύτερος χώρος · Esc ⇒ έξω', EPILOGES, async () => {
  const s = await anoixe(pseytikiVasi({ xoroi: true }));
  const pontiki = (type, [x, y], extra = {}) => s.cdp('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const mesa = () => s.trexe(`return !document.querySelector(${JSON.stringify(MESA)}).hidden;`);
  const ypsos = () => s.trexe('return __v3.kamera.katastasi().thesi[1];');
  try {
    await s.perimene(`document.querySelector(${JSON.stringify(LAVI)}).getAttribute('aria-disabled') === 'false'`);
    const prin = await s.trexe('return __v3.kamera.katastasi();');

    // σύρσιμο από το ανθρωπάκι στο κέντρο του 3D
    // ο καμβάς μέσα στην οθόνη (το ανθρωπάκι είναι στην κάτω άκρη του)· άφημα στη μέση του ορατού μέρους του
    const [apo, pros] = await s.trexe(`const c = document.querySelector('#v3'); c.scrollIntoView({ block: 'end' });
      const l = document.querySelector(${JSON.stringify(LAVI)}).getBoundingClientRect(), b = c.getBoundingClientRect();
      const pano = Math.max(b.top, 0), kato = Math.min(b.bottom, innerHeight);
      return [[l.left + l.width / 2, l.top + l.height / 2], [b.left + b.width / 2, (pano + kato) / 2]];`);
    assert.equal(await s.trexe(`return !!document.elementFromPoint(${apo[0]}, ${apo[1]})?.closest('button')?.classList.contains('${LAVI.slice(1)}');`), true, 'το ανθρωπάκι κάτω από τον δείκτη');
    assert.equal(await s.trexe(`return document.elementFromPoint(${pros[0]}, ${pros[1]})?.id;`), 'v3', 'ο καμβάς στο σημείο αφήματος');
    await s.trexe(`window.__ag = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click']) document.addEventListener(t, e => __ag.push([t, e.pointerId, e.target.id || e.target.className]), true);`);
    await pontiki('mouseMoved', apo);
    await pontiki('mousePressed', apo, { button: 'left', buttons: 1, clickCount: 1 });
    // ΑΝΘΡ-ΣΥΡΣΗ (#448): σε κάθε βήμα το εικονίδιο της σύρσης είναι κάτω από τον δείκτη (ανοχή 3 px), δείκτης grabbing
    const fantasma = `(() => { const f = document.querySelector('.v3-mesa-fantasma'); if (!f) return null; const r = f.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, egkyro: f.dataset.egkyro, kersoras: document.documentElement.style.cursor }; })()`;
    for (let i = 1; i <= 8; i++) {
      const p = [apo[0] + (pros[0] - apo[0]) * i / 8, apo[1] + (pros[1] - apo[1]) * i / 8];
      // με πατημένο κουμπί δηλώνεται και το button: 'left' (όπως σε αληθινό σύρσιμο)· χωρίς αυτό ο Chromium παίρνει την κίνηση
      // για κίνηση χωρίς κουμπί και ακυρώνει το pointer capture, οπότε το σύρσιμο χάνεται κατά τύχη
      await pontiki('mouseMoved', p, { button: 'left', buttons: 1 });
      const f = await s.trexe(`return ${fantasma};`);
      assert.ok(f, `βήμα ${i}: το εικονίδιο της σύρσης στη σελίδα`);
      assert.ok(Math.hypot(f.x - p[0], f.y - p[1]) <= 3, `βήμα ${i}: το εικονίδιο στον δείκτη (${f.x}, ${f.y}) ≠ (${p[0]}, ${p[1]})`);
      assert.equal(f.kersoras, 'grabbing');
    }
    await s.perimene(`${fantasma}?.egkyro === 'true'`, 'ένδειξη «έγκυρο» πάνω από χώρο', 3000);
    await pontiki('mouseReleased', pros, { button: 'left', clickCount: 1 });
    assert.equal(await s.trexe(`return document.querySelectorAll('.v3-mesa-fantasma').length;`), 0, 'μετά το άφημα το εικονίδιο φεύγει');
    try { await s.perimene(`!document.querySelector(${JSON.stringify(MESA)}).hidden`, 'μέσα μετά το σύρσιμο', 5000); } catch (e) {
      const diag = await s.trexe(`const M = await import('./v3/mesa.js'), c = document.querySelector('#v3');
        const fs = __v3.oratoiOrofoi().map(id => __v3.stoixeia(id).filter(M.einaiXoros).map(f => f.bb));
        const st = __v3.oratoiOrofoi().map(id => __v3.stoixeia(id));
        return JSON.stringify({ ag: __ag, kam: __v3.kamera.katastasi(), xoroi: fs, rect: c.getBoundingClientRect(),
          hit: st.map(f => M.xorosApoOthoni(__v3, c, ${pros[0]}, ${pros[1]}, f)), mesa: !!M.mesaEnergo(__v3) });`);
      assert.fail(`${e.message}\n${diag}`);
    }
    assert.equal(await s.trexe('return __v3.kamera.katastasi().provoli;'), 'prooptiki');
    // η κάμερα πάει ομαλά: περιμένουμε να φτάσει σε ύψος ματιού (1,60 πάνω από το δάπεδο του 1ου ή του 2ου ορόφου)
    await s.perimene('[1.7, 4.7].some(v => Math.abs(__v3.kamera.katastasi().thesi[1] - v) < 0.05)', 'ύψος ματιού');
    const y = await ypsos();
    assert.ok([1.7, 4.7].some(v => Math.abs(y - v) < 0.05), `ύψος ματιού πάνω από το δάπεδο ενός χώρου: ${y}`);
    assert.equal(await s.trexe(`return document.querySelector(${JSON.stringify(LAVI)}).hidden;`), true);
    assert.equal(await s.trexe(`return document.querySelectorAll('${MESA} .v3-mesa-kinisi').length;`), 4, 'κουμπιά κίνησης για την αφή');

    // «Έξοδος» ⇒ η όψη πριν
    await s.klik('.v3-mesa-exodos');
    await s.perimene(`document.querySelector(${JSON.stringify(MESA)}).hidden && !document.querySelector(${JSON.stringify(LAVI)}).hidden`);
    await s.perimene(`__v3.kamera.katastasi().provoli === ${JSON.stringify(prin.provoli)}`);

    // κλικ χωρίς σύρσιμο ⇒ μέσα· Esc ⇒ έξω
    await s.klik(LAVI);
    await s.perimene(`!document.querySelector(${JSON.stringify(MESA)}).hidden`);
    assert.equal(await mesa(), true);
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await s.perimene(`document.querySelector(${JSON.stringify(MESA)}).hidden`);

    // #448: ροδέλα προς τα έξω από μέσα ⇒ έξω, όπως το «Έξοδος» (κρύβεται, ξαναφαίνεται το ανθρωπάκι)
    await s.klik(LAVI);
    await s.perimene(`!document.querySelector(${JSON.stringify(MESA)}).hidden`);
    const kentro = await s.trexe(`const b = document.querySelector('#v3').getBoundingClientRect();
      return [b.left + b.width / 2, (Math.max(b.top, 0) + Math.min(b.bottom, innerHeight)) / 2];`);
    for (let i = 0; i < 12; i++) await pontiki('mouseWheel', kentro, { deltaX: 0, deltaY: 100 });
    await s.perimene(`document.querySelector(${JSON.stringify(MESA)}).hidden && !document.querySelector(${JSON.stringify(LAVI)}).hidden`, 'ροδέλα έξω ⇒ έξοδος', 3000);

    // ΑΝΘΡ-ΣΥΡΣΗ (#448): άκυρο άφημα (πίσω πάνω στο κουμπί) ⇒ δεν μπαίνει, το εικονίδιο γυρίζει και σβήνει.
    // Το κουμπί ξαναμετριέται: μετά την είσοδο / έξοδο η σελίδα μπορεί να κύλησε.
    apo.splice(0, 2, ...await s.trexe(`const l = document.querySelector(${JSON.stringify(LAVI)}).getBoundingClientRect();
      return [l.left + l.width / 2, l.top + l.height / 2];`));
    assert.equal(await s.trexe(`return !!document.elementFromPoint(${apo[0]}, ${apo[1]})?.closest('button')?.classList.contains('${LAVI.slice(1)}');`), true, 'το ανθρωπάκι κάτω από τον δείκτη (2)');
    await pontiki('mouseMoved', apo);
    await pontiki('mousePressed', apo, { button: 'left', buttons: 1, clickCount: 1 });
    for (const p of [[apo[0] - 40, apo[1] - 40], [apo[0] - 20, apo[1] - 20], apo]) await pontiki('mouseMoved', p, { button: 'left', buttons: 1 });
    await s.perimene(`document.querySelector('.v3-mesa-fantasma')?.dataset.egkyro === 'false'`, 'ένδειξη «άκυρο» πάνω από το κουμπί', 3000);
    await pontiki('mouseReleased', apo, { button: 'left', clickCount: 1 });
    await s.perimene(`!document.querySelector('.v3-mesa-fantasma')`, 'το εικονίδιο σβήνει μετά την επιστροφή', 3000);
    assert.equal(await mesa(), false, 'άκυρο άφημα: έξω');
    assert.equal(await s.trexe(`return document.documentElement.style.cursor;`), '');
    assert.deepEqual(katharh(s), []);
  } finally { await s.kleise(); }
});
