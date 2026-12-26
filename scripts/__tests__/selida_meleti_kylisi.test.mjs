// ΣΧΕΔ-ΕΝΙΑΙΟ-26 (ADR-0017): στην ΑΛΗΘΙΝΗ meleti.html, σε κινητό, το πάτημα «Κάτοψη» / «3D» / «Αναπτύγματα» φέρνει το σχέδιο στην
// οθόνη· στον υπολογιστή, όπου φαίνεται ήδη, η σελίδα δεν κουνιέται.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ELAXISTO_ORATO, fainetaiArketa } from '../../public/v3/kylisi_provolis.js';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';

test('fainetaiArketa: έξω, στην άκρη, μισό, ψηλότερο από την οθόνη', () => {
  assert.equal(fainetaiArketa({ top: 2700, bottom: 3300 }, 800), false, 'κάτω από την οθόνη');
  assert.equal(fainetaiArketa({ top: -900, bottom: -100 }, 800), false, 'πάνω από την οθόνη');
  assert.equal(fainetaiArketa({ top: 700, bottom: 1300 }, 800), false, 'μόνο 100 από τα 600 px');
  assert.equal(fainetaiArketa({ top: 500, bottom: 1100 }, 800), true, 'το μισό φαίνεται');
  assert.equal(fainetaiArketa({ top: 100, bottom: 2000 }, 800), true, 'ψηλότερο από την οθόνη');
});

const orato = s => s.trexe(`const r = document.querySelector('#stage').getBoundingClientRect();
  return { mero: (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / Math.min(r.height, innerHeight), y: Math.round(scrollY) };`);

test('μελέτη 390 px: κάθε κουμπί προβολής φέρνει το σχέδιο στην οθόνη· 1200 px: η σελίδα δεν κουνιέται', EPILOGES, async () => {
  const s = await anoixeMeleti(390);
  try {
    await s.perimene(`document.querySelector('#layers [data-ep-k]')`);
    await s.klik('#lyt');   // με ανοιχτή τη λίστα «Επίπεδα» το σχέδιο είναι χαμηλά, έξω από την οθόνη
    for (const k of ['#v2', '#v3', '#v4']) {
      await s.trexe(`scrollTo(0, 0);`);
      assert.ok((await orato(s)).mero < ELAXISTO_ORATO, `${k}: το σχέδιο ξεκινά έξω από την οθόνη`);
      await s.klik(k);
      await s.perimene(`scrollY > 0 && Math.abs(document.querySelector('#stage').getBoundingClientRect().top) < 2`, `${k}: η σελίδα πήγε στο σχέδιο`, 5_000);
      assert.equal(await s.trexe(`return document.querySelector('${k}').getAttribute('aria-pressed');`), 'true');
    }
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 1200, height: 800, deviceScaleFactor: 1, mobile: false });
    await s.trexe(`scrollTo(0, 0);`);
    for (const k of ['#v3', '#v2']) {
      await s.klik(k);
      await new Promise(r => setTimeout(r, 300));
      assert.equal((await orato(s)).y, 0, `${k}: στον υπολογιστή δεν κυλά`);
    }
  } finally { await s.kleise(); }
});
