// ΕΠΙΠ-ΚΙΝ-01: σελίδα ελέγχων σε κινητό με αφή, κατακόρυφα: η σελίδα δεν βγαίνει έξω από την οθόνη στο πλάι και το μενού
// «Επίπεδα» φαίνεται ολόκληρο. Στοιχείο πιο φαρδύ από την οθόνη αφήνει τον browser να κυλήσει ή να μεγεθύνει τη σελίδα στο
// πλάι, και τότε κόβονται τα ονόματα στα αριστερά.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

/** Πόσο βγαίνει η σελίδα στο πλάι, ποια στοιχεία φταίνε (όσα δεν τα κόβει ή τα κυλά πρόγονος), και τι κόβεται από το μενού. */
const metra = s => s.trexe(`const W = innerWidth, onoma = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).join('.') : '');
  const kovetai = e => { for (let p = e.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) if (getComputedStyle(p).overflowX !== 'visible') return true; return false; };
  const ola = [...document.body.querySelectorAll('*')].filter(e => e.checkVisibility({ visibilityProperty: true })).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width && r.height);
  const exo = ola.filter(([e, r]) => (r.right > W + 1 || r.left < -1) && !kovetai(e)).map(([e, r]) => onoma(e) + ' ' + Math.round(r.left) + '…' + Math.round(r.right));
  const menou = [...document.querySelectorAll('#lyp button')].filter(b => b.getClientRects().length).map(b => [b, b.getBoundingClientRect()]);
  const lyp = document.querySelector('#lyp');
  return { platos: W, selida: document.documentElement.scrollWidth, vv: [visualViewport.width, visualViewport.scale], exo: exo.slice(0, 12), koumpia: menou.length,
    menou: menou.filter(([, r]) => r.left < 0 || r.right > W).map(([b, r]) => b.textContent.trim() + ' ' + Math.round(r.left) + '…' + Math.round(r.right)), lyp: [lyp.scrollWidth, lyp.clientWidth] };`);

for (const platos of [390, 412]) {
  test(`κινητό ${platos} px: καμία πλάγια κύλιση, «Επίπεδα» ολόκληρα στην οθόνη, σε Κάτοψη / 3D / Κάτοψη + 3D`, EPILOGES, async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi({ klasi: true, xoroi: true, akinita: true }), platos, ypsos: 844 });
    try {
      await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await s.cdp('Emulation.setDeviceMetricsOverride', { width: platos, height: 844, deviceScaleFactor: 2, mobile: true });
      await s.perimene(`document.querySelector('.v3bar .k-perissotera') && matchMedia('(pointer: coarse)').matches`);
      const ap = {};
      for (const p of await s.trexe(`return [...document.querySelectorAll('#prov [data-p]')].map(b => b.dataset.p);`)) {
        await s.trexe(`document.querySelector('#prov [data-p="${p}"]').click();`);
        if (p !== 'katopsi') await s.perimene(`document.querySelector('#v3layers .v3-ep-gr') && document.querySelector('#v3msg').hidden`);
        await s.trexe(`await new Promise(r => setTimeout(r, 300));`);
        ap[p] = await metra(s);
        if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}_${platos}_${p}.png`, await s.eikona());
      }
      const lathi = Object.entries(ap).filter(([, m]) => m.selida > m.platos || m.platos !== platos || m.exo.length || m.menou.length || m.lyp[0] > m.lyp[1]);
      assert.equal(Object.keys(ap).length, 3);
      assert.deepEqual(lathi, [], JSON.stringify(ap, null, 1));
    } finally { await s.kleise(); }
  });
}
