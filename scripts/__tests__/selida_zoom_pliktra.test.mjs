// ΠΛΗΚΤΡΑ-3D-01 στις ΑΛΗΘΙΝΕΣ σελίδες, σε Chromium, με συνθετικά δεδομένα και πραγματικά πλήκτρα (CDP): + / − ζουμάρουν το 3D·
// στην «Κάτοψη + 3D» μόνο το σχέδιο που χρησιμοποιήθηκε τελευταίο. Η λογική χωρίς browser: v3_pliktra και v3_zoom.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida } from './selida_chromium.mjs';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
const PLIKTRA = { '+': ['NumpadAdd', 107], '=': ['Equal', 187], '-': ['Minus', 189] };

async function pata(s, key, modifiers = 0) {
  const [code, windowsVirtualKeyCode] = PLIKTRA[key];
  for (const type of ['rawKeyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode, modifiers });
  await new Promise(r => setTimeout(r, 100));
}
/** Κλικ με το ποντίκι σε σημείο του στοιχείου όπου δεν το σκεπάζει τίποτα. */
async function xrisi(s, selector) {
  const k = await s.trexe(`const el = document.querySelector('${selector}'); el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    for (let y = Math.max(r.top, 0) + 20; y < Math.min(r.bottom, innerHeight); y += 20) for (let x = r.left + 20; x < r.right; x += 20) {
      const e = document.elementFromPoint(x, y); if (e && (e === el || el.contains(e))) return { x, y };
    }
    return null;`);
  assert.ok(k, `${selector}: ελεύθερο σημείο`);
  for (const type of ['mousePressed', 'mouseReleased']) await s.cdp('Input.dispatchMouseEvent', { type, ...k, button: 'left', clickCount: 1 });
  await new Promise(r => setTimeout(r, 300));
}

test('σελίδα ελέγχων: + / − στο 3D, και στην «Κάτοψη + 3D» μόνο στο τελευταίο σχέδιο', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=dipla', allagi });
  const kat = () => s.trexe(`return { d3: __v3.kamera.katastasi().ypsos, kat: Number(document.querySelector('#plan').getAttribute('viewBox').split(' ')[2]) };`);
  try {
    await s.perimene(`window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`);
    await s.trexe(`document.activeElement?.blur();`);
    await xrisi(s, '#v3');
    let a = await kat();
    await pata(s, '+');
    let b = await kat();
    assert.ok(b.d3 < a.d3 && b.kat === a.kat, `3D: + φέρνει κοντά μόνο το 3D (${JSON.stringify([a, b])})`);
    await pata(s, '-'); await pata(s, '-');
    a = await kat();
    assert.ok(a.d3 > b.d3 && a.kat === b.kat, '3D: − πιο μακριά');
    await pata(s, '=', 2);
    assert.deepEqual(await kat(), a, 'Ctrl και =: του browser');

    await xrisi(s, '#plan');
    a = await kat();
    await pata(s, '+');
    b = await kat();
    assert.ok(b.d3 === a.d3 && b.kat < a.kat, `κάτοψη: μόνο η κάτοψη (${JSON.stringify([a, b])})`);

    await s.klik('button[data-p="3d"]');
    await s.perimene(`!document.querySelector('#plan').getClientRects().length`, 'μόνο το 3D');
    a = await kat();
    await pata(s, '=');
    assert.ok((await kat()).d3 < a.d3, 'μόνο 3D: ζουμάρει χωρίς νέο κλικ');
    await s.trexe(`const i = document.createElement('input'); i.id = 'pedio-dokimis'; document.body.append(i); i.focus();`);
    a = await kat();
    await pata(s, '+');
    assert.equal((await kat()).d3, a.d3, 'σε πεδίο κειμένου: το 3D μένει');
    assert.deepEqual(s.konsola.filter(k => !/GPU stall|GL Driver/.test(k)), []);
  } finally { await s.kleise(); }
});

test('σελίδα μελέτης: + πιο κοντά και − πιο μακριά, χωρίς κλικ πριν', EPILOGES, async () => {
  const s = await anoixeMeleti(1200, { montelo: true });
  const ypsos = () => s.trexe(`return __plaisio.apotelesma().v3.kamera.katastasi().ypsos;`);
  try {
    await s.perimene(`window.__plaisio?.apotelesma()?.v3`, 'το 3D του ακινήτου');
    await new Promise(r => setTimeout(r, 1000));   // η αρχική εστίαση (450 ms)
    const arxi = await ypsos();
    for (let i = 0; i < 6; i++) await pata(s, '+');
    const konta = await ypsos();
    assert.ok(Math.abs(konta / arxi - 0.95 ** 6) < 0.01, `έξι φορές +: ${arxi} → ${konta}`);
    for (let i = 0; i < 6; i++) await pata(s, '-');
    assert.ok(Math.abs(await ypsos() / arxi - 1) < 0.01, 'έξι φορές −: πίσω');
  } finally { await s.kleise(); }
});
