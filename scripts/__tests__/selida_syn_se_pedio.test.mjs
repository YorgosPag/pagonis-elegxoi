// ΠΛΗΚΤΡΑ-3D-01: όσο ο χρήστης γράφει σε πεδίο, τα πλήκτρα της σελίδας ελέγχων (+, =, −, Shift+γράμμα, αριθμός ορόφου) δεν
// αλλάζουν την κάτοψη. ΑΛΗΘΙΝΗ σελίδα σε Chromium, συνθετικά δεδομένα, πραγματικά πλήκτρα (CDP).
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida } from './selida_chromium.mjs';
import { EPILOGES } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const PLIKTRA = { '+': ['NumpadAdd', 107], '=': ['Equal', 187], '-': ['Minus', 189] };
const PEDIA = { input: '<input>', textarea: '<textarea></textarea>', select: '<select><option>α</option></select>', contenteditable: '<div contenteditable="true">α</div>' };

test('κάτοψη: + = − ζουμάρουν χωρίς εστίαση σε πεδίο, και καθόλου όσο γράφεις', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi() });
  const platos = () => s.trexe(`return Number(document.querySelector('#plan').getAttribute('viewBox').split(' ')[2]);`);
  const pata = async key => {
    const [code, windowsVirtualKeyCode] = PLIKTRA[key];
    for (const type of ['rawKeyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode });
    await new Promise(r => setTimeout(r, 60));
  };
  try {
    await s.perimene(`document.querySelector('#plan').getAttribute('viewBox')`, 'η κάτοψη');
    await s.trexe(`document.activeElement?.blur();`);
    for (const [key, mikrainei] of [['+', true], ['=', true], ['-', false]]) {
      const prin = await platos();
      await pata(key);
      const meta = await platos();
      assert.ok(mikrainei ? meta < prin : meta > prin, `χωρίς πεδίο, ${key}: ${prin} → ${meta}`);
    }
    for (const [onoma, html] of Object.entries(PEDIA)) {
      await s.trexe(`const d = document.createElement('div'); d.id = 'pedio-dokimis'; d.innerHTML = ${JSON.stringify(html)}; document.body.append(d); d.firstElementChild.focus();`);
      assert.equal(await s.trexe(`return document.querySelector('#pedio-dokimis').contains(document.activeElement);`), true, `${onoma}: εστίαση`);
      const prin = await platos();
      for (const key of ['+', '=', '-', '-']) { await pata(key); assert.equal(await platos(), prin, `σε ${onoma}, ${key}: η κάτοψη μένει`); }
      await s.trexe(`document.querySelector('#pedio-dokimis').remove();`);
    }
    const prin = await platos();
    await pata('+');
    assert.ok(await platos() < prin, 'μετά το πεδίο το + ζουμάρει ξανά');
  } finally { await s.kleise(); }
});
