// #112: το κοινό μενού .k-menou (menou.js + koino.css) σε Chromium, πάνω στην αληθινή σελίδα: πραγματικό ποντίκι και πλήκτρα.
// Η ομάδα κουμπιών φτιάχνεται εδώ όπως του index.html (#v3emf, aria-pressed + χειρισμός της σελίδας στην ομάδα).
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 120_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

const STISE = `
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'koino.css'; document.head.append(l);
  await new Promise(r => { l.onload = r; l.onerror = r; });
  const { menou } = await import('./menou.js');
  const riza = document.createElement('div');
  riza.style.cssText = 'position:fixed;left:40px;top:40px;z-index:100';
  riza.innerHTML = '<span class="k-menou"><button id="dk">Εμφάνιση</button><div id="dl">'
    + [['skiasi', 'Σκίαση'], ['grammes', 'Γραμμές'], ['xray', 'X-ray'], ['syrma', 'Σύρμα']]
      .map(([k, t], i) => '<button data-e="' + k + '" aria-pressed="' + (i === 0) + '"' + (k === 'xray' ? ' disabled' : '') + '>' + t + '</button>').join('')
    + '</div></span><button id="exo">έξω</button>';
  document.body.append(riza);
  const dl = document.getElementById('dl');
  window.__epiloges = [];
  dl.onclick = e => { const b = e.target.closest('button'); if (!b) return; window.__epiloges.push(b.dataset.e);
    dl.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); };
  window.__m = menou(document.getElementById('dk'), dl, { etiketa: 'Εμφάνιση' });
  return true;`;

test('.k-menou σε Chromium: ποντίκι, βελάκια, Enter, Esc, κλικ έξω· το αναδυόμενο φαίνεται κάτω από το κουμπί', EPILOGES, async () => {
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi() });
  const pliktro = async (key, code = key) => {
    const vk = { ArrowDown: 40, ArrowUp: 38, Enter: 13, Escape: 27, End: 35, Home: 36 }[key];
    for (const type of ['keyDown', 'keyUp']) await s.cdp('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk, ...(key === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}) });
  };
  const k = () => s.trexe(`const k = document.getElementById('dk'), l = document.getElementById('dl'), a = document.activeElement;
    return { anoixto: !l.hidden, expanded: k.getAttribute('aria-expanded'), etiketa: k.textContent, estiasi: a.id || a.dataset.e || a.tagName,
      checked: [...l.querySelectorAll('button')].map(b => b.getAttribute('aria-checked')), epiloges: window.__epiloges };`);
  try {
    assert.equal(await s.trexe(STISE), true);
    assert.deepEqual(await k(), { anoixto: false, expanded: 'false', etiketa: 'Εμφάνιση: Σκίαση▾', estiasi: 'BODY', checked: ['true', 'false', 'false', 'false'], epiloges: [] });

    // ποντίκι: άνοιγμα, το αναδυόμενο είναι ορατό, κάτω από το κουμπί, πάνω από τη σελίδα
    await s.klik('#dk');
    const g = await s.trexe(`const k = document.getElementById('dk').getBoundingClientRect(), l = document.getElementById('dl').getBoundingClientRect(),
      b = document.querySelector('#dl [data-e=grammes]').getBoundingClientRect(), p = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return { kato: l.top >= k.bottom, platos: l.width >= k.width, ypsos: b.height >= 32 && b.height <= 40, pano: p && p.dataset.e };`);
    assert.deepEqual(g, { kato: true, platos: true, ypsos: true, pano: 'grammes' });
    await s.klik('#dl [data-e=grammes]');
    await s.perimene(`document.getElementById('dl').hidden`);
    let t = await k();
    assert.deepEqual([t.etiketa, t.epiloges, t.checked, t.estiasi], ['Εμφάνιση: Γραμμές▾', ['grammes'], ['false', 'true', 'false', 'false'], 'dk']);

    // πληκτρολόγιο: ↓ ανοίγει στην επιλεγμένη, ↓ πηδά το ανενεργό X-ray, Enter επιλέγει και γυρίζει στο κουμπί
    await pliktro('ArrowDown');
    t = await k();
    assert.deepEqual([t.anoixto, t.expanded, t.estiasi], [true, 'true', 'grammes']);
    await pliktro('ArrowDown');
    assert.equal((await k()).estiasi, 'syrma');
    await pliktro('Enter');
    await s.perimene(`document.getElementById('dl').hidden`);
    t = await k();
    assert.deepEqual([t.etiketa, t.epiloges.at(-1), t.estiasi], ['Εμφάνιση: Σύρμα▾', 'syrma', 'dk']);

    // Esc κλείνει χωρίς επιλογή· κλικ έξω κλείνει
    await pliktro('ArrowDown');
    await pliktro('Home');
    assert.equal((await k()).estiasi, 'skiasi');
    await pliktro('Escape');
    t = await k();
    assert.deepEqual([t.anoixto, t.estiasi, t.epiloges.length], [false, 'dk', 2]);
    await s.klik('#dk');
    await s.klik('#exo');
    assert.equal((await k()).anoixto, false);
    assert.deepEqual(s.konsola.filter(x => !/GPU stall|GL Driver|GPU-process/i.test(x)), []);
  } finally { await s.kleise(); }
});
