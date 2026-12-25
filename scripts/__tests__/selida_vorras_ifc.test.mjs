// ΚΑΤ-ΒΟΡ-IFC στην αληθινή σελίδα, σε Chromium: ο βορράς από το IFC (/dedomena3d/<έργο>/index, ΣΥΓ-Δ) υπερισχύει
// της μελέτης· κύβος = βέλος· axonas_Y → κανένα βέλος· χωρίς index → η μελέτη (μεταβατικά)· χαλασμένο sha → η μελέτη.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';
import { PROEPILOGI } from '../../public/proepilogi.js';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const EPILOGES = { timeout: 240_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const FORTOSE = `window.__v3 && document.querySelector('#v3msg').hidden && __v3.oratoiOrofoi().length`;
const DEG = 180 / Math.PI;
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);
/** voras όπως το exagogi.voras() του pagonis-bim: gonia_moires = atan2(−x, y), αριστερόστροφα από τον +Y. */
const voras = (pigi, x, y) => ({ pigi, dianysma_ifc: [x, y], gonia_moires: Math.atan2(-x, y) * DEG });
const eggrafi = d => { const json = JSON.stringify({ orofoi: [{ id: '1' }], voras: d }); return { sha: createHash('sha256').update(json).digest('hex'), json }; };

/** ifc: το voras του index (undefined = κανένα index)· geo: η μελέτη (μεταβατική πηγή). */
async function anoixe({ query = '', ifc, geo = { vorras_deg: -7 }, xalasmeno = false } = {}) {
  const vasi = pseytikiVasi(), E = JSON.parse(vasi[`erga/${PROEPILOGI}`].ergo);
  E.meletes = [{ kwd: 'K-QQ-2.03' }];
  vasi[`erga/${PROEPILOGI}`].ergo = JSON.stringify(E);
  vasi[`meletes/${PROEPILOGI}/K-QQ-2_03/json`] = JSON.stringify({ geo });
  if (ifc !== undefined) {
    const e = eggrafi(ifc);
    vasi[`dedomena3d/${PROEPILOGI}/index`] = xalasmeno ? { ...e, sha: '0'.repeat(64) } : e;
  }
  return anoixeSelida({ publicRiza: PUBLIC, vasi, query, allagi });
}
const velos = s => s.trexe(`const m = document.querySelector('#northr').getScreenCTM(); return document.querySelector('#north').hidden ? null : Math.atan2(m.b, m.a) * 180 / Math.PI;`);
const lathi = s => s.konsola.filter(k => !/GPU stall|GL Driver|GPU-process/i.test(k));

test('ΚΑΤ-ΒΟΡ-IFC: TrueNorth του IFC υπερισχύει της μελέτης· βέλος = −gonia_moires, κύβος = βέλος', EPILOGES, async () => {
  // βορράς 25° αριστερόστροφα από τον +Y στο IFC ⇒ −25° στη σελίδα· η μελέτη λέει +7°: πρέπει να ΜΗΝ φανεί
  const s = await anoixe({ query: '?provoli=dipla', ifc: voras('TrueNorth', -Math.sin(25 / DEG), Math.cos(25 / DEG)) });
  try {
    await s.perimene(FORTOSE);
    await s.perimene(`!document.querySelector('#north').hidden`);
    const v = await velos(s);
    assert.ok(Math.abs(v - -25) < 0.1, `βέλος ${v}`);
    assert.ok(Math.abs((await s.trexe(`return __v3.kyvos.vorras();`)) - v) < 0.1);
    assert.deepEqual(lathi(s), []);
  } finally { await s.kleise(); }
});

test('ΚΑΤ-ΒΟΡ-IFC: axonas_Y → κανένα βέλος (ποτέ 0, ούτε η μελέτη) και μήνυμα «λείπει ο βορράς από το IFC»', EPILOGES, async () => {
  const s = await anoixe({ ifc: voras('axonas_Y', 0, 1) });
  try {
    await s.perimene(`performance.getEntriesByType('resource').some(r => decodeURIComponent(r.name).includes('/dedomena3d/'))`);
    await new Promise(r => setTimeout(r, 500));
    assert.equal(await velos(s), null);
    assert.ok(s.konsola.some(k => /Λείπει ο βορράς από το IFC/.test(k)), JSON.stringify(s.konsola));
    assert.equal(await s.trexe(`return performance.getEntriesByType('resource').some(r => decodeURIComponent(r.name).includes('/meletes/'));`), false);
  } finally { await s.kleise(); }
});

test('ΚΑΤ-ΒΟΡ-IFC: χωρίς index → η μελέτη (μεταβατικά), χωρίς προειδοποίηση· index με λάθος sha256 → δεν εμπιστεύεται το IFC', EPILOGES, async () => {
  for (const [epiloges, lathos] of [[{}, false], [{ ifc: voras('TrueNorth', 1, 0), xalasmeno: true }, true]]) {
    const s = await anoixe(epiloges);
    try {
      await s.perimene(`!document.querySelector('#north').hidden`);
      assert.ok(Math.abs((await velos(s)) - 7) < 0.1);
      assert.equal(lathi(s).some(k => /sha256/.test(k)), lathos, JSON.stringify(s.konsola));
      if (!lathos) assert.deepEqual(lathi(s), []);
    } finally { await s.kleise(); }
  }
});
