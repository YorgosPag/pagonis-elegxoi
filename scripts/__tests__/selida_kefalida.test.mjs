// Η κεφαλίδα της ΑΛΗΘΙΝΗΣ σελίδας ελέγχων με ό,τι έχει στην πράξη: τέσσερις καρτέλες, έκδοση, κώδικας, PDF, «Ομάδα», λογαριασμός.
// Τίποτα δεν κόβεται, με ποντίκι και με αφή. Κάτω από 480 px δεν χωρούν όλα και αυτό δεν ελέγχεται εδώ.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };

test('κεφαλίδα σελίδας ελέγχων: τίποτα δεν κόβεται, και ο αριθμός έκδοσης μένει ορατός', EPILOGES, async () => {
  const vasi = pseytikiVasi(), e = vasi[`erga/${PROEPILOGI}`];
  e.ergo = JSON.stringify({ ...JSON.parse(e.ergo), ekdosi: { v: '155.10.0', t: '27/12/2026 · 10:00' }, omada: [{ onoma: 'Δοκιμή Παράδειγμα', idiotita: 'Μηχανικός' }] });
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi });
  try {
    await s.perimene(`document.querySelector('#kelyfos .k-kelyfos-logariasmos') && document.querySelector('#kelyfos .k-kelyfos-omada')`);
    await s.trexe(`const { deixeEkdosi } = await import('/ekdosi.js'); deixeEkdosi(document, { sha: 'a1'.repeat(20), ora: '2026-12-27T08:00:00Z' });`);
    for (const afi of [false, true]) {
      await s.cdp('Emulation.setTouchEmulationEnabled', { enabled: afi });
      for (const width of [480, 660, 661, 667, 720, 721, 768, 960, 961, 1024]) {
        await s.cdp('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: afi });
        const m = await s.trexe(`const h = document.getElementById('kelyfos'), H = h.getBoundingClientRect(), v = document.getElementById('ver').getBoundingClientRect(), n = document.getElementById('vern').getBoundingClientRect();
          const l = [...h.querySelectorAll('.k-kartela, #ver, .k-kelyfos-pdf, .k-kelyfos-omada, .k-kelyfos-logariasmos')].map(x => ({ x: x.id || x.className, b: x.getBoundingClientRect() }));
          return { plithos: l.length, xeilizei: h.scrollWidth - h.clientWidth, exo: l.filter(({ b }) => b.width < 20 || b.left < 0 || b.right > H.right || b.top < H.top - 1 || b.bottom > H.bottom + 1).map(({ x }) => x),
            pano: l.slice(1).filter(({ b }) => l.some(({ b: a }) => a !== b && a.left < b.left && a.right > b.left + 1)).map(({ x }) => x), arithmos: document.getElementById('vern').innerText.includes('155.10.0') && n.top >= v.top - 1 && n.bottom <= v.bottom + 1 };`);
        assert.deepEqual(m, { plithos: 8, xeilizei: 0, exo: [], pano: [], arithmos: true }, `${width} px, ${afi ? 'αφή' : 'ποντίκι'}`);
      }
    }
  } finally { await s.kleise(); }
});
