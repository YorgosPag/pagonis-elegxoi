// ΕΚΔ-03: μετά από νέο ανέβασμα, η ΑΠΛΗ ανανέωση της αληθινής σελίδας δείχνει τη νέα έκδοση και τρέχει τον νέο κώδικα.
// Ο server απαντά με τις κεφαλίδες του firebase.json και με Etag / 304, όπως το Hosting, και η cache του browser μένει ανοιχτή.
// Μάρτυρας: με max-age το ίδιο τεστ βλέπει τον παλιό κώδικα, άρα θα έπιανε μια αλλαγή των κεφαλίδων.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PROEPILOGI } from '../../public/proepilogi.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const RIZA = new URL('../../', import.meta.url);
const PUBLIC = fileURLToPath(new URL('public', RIZA));
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const kefalides = JSON.parse(readFileSync(new URL('firebase.json', RIZA), 'utf8')).hosting.headers;

/** Ανοίγει την παλιά έκδοση, «ανεβάζει» νέα, κάνει απλή ανανέωση. Επιστρέφει τι δείχνει η σελίδα και πόσα 304 δόθηκαν. */
async function meAnaneosi(cacheControl) {
  const vasi = pseytikiVasi(), e = vasi[`erga/${PROEPILOGI}`];
  let ekdosi = '1.1.0', n304 = 0;
  const anevase = v => { ekdosi = v; e.ergo = JSON.stringify({ ...JSON.parse(e.ergo), ekdosi: { v, t: '01/01/2027 10:00 π.μ.' } }); };
  anevase('1.1.0');
  const apantisi = (req, res, { p, f, typos }) => {
    let soma = readFileSync(f);
    if (p === '/index.html') soma = Buffer.from(`${soma}\n<script>window.__html = '${ekdosi}';</script>`);
    if (p === '/ekdosi.js') soma = Buffer.from(`${soma}\nwindow.__kodikas = '${ekdosi}';`);
    const etag = `"${createHash('sha256').update(soma).digest('hex')}"`, h = { 'content-type': typos, 'cache-control': cacheControl, etag };
    if (req.headers['if-none-match'] === etag) { n304++; res.writeHead(304, h); res.end(); } else { res.writeHead(200, h); res.end(soma); }
    return true;
  };
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, apantisi });
  const deixnei = async () => {
    await s.perimene(`document.getElementById('eisodos')?.hidden && document.getElementById('vern')?.textContent && window.__html && window.__kodikas`);
    return s.trexe(`return { arithmos: document.getElementById('vern').textContent.split(' ').at(-1), html: window.__html, kodikas: window.__kodikas };`);
  };
  try {
    assert.deepEqual(await deixnei(), { arithmos: '1.1.0', html: '1.1.0', kodikas: '1.1.0' });
    anevase('1.2.0');
    await new Promise(r => setTimeout(r, 2000));
    assert.equal((await deixnei()).arithmos, '1.1.0', 'ανοιχτή σελίδα: δεν μαθαίνει τη νέα έκδοση χωρίς ανανέωση');
    await s.trexe('window.__palia = true;');
    await s.cdp('Page.reload', { ignoreCache: false });
    await s.perimene('!window.__palia', 'η σελίδα ανανεώθηκε');
    return { ...await deixnei(), n304 };
  } finally { await s.kleise(); }
}

test('απλή ανανέωση με τις κεφαλίδες του firebase.json → νέος αριθμός και νέος κώδικας', EPILOGES, async () => {
  const ola = kefalides.filter(x => x.source === '**').flatMap(x => x.headers).filter(x => x.key.toLowerCase() === 'cache-control');
  assert.equal(ola.length, 1);
  const { n304, ...deixnei } = await meAnaneosi(ola[0].value);
  assert.deepEqual(deixnei, { arithmos: '1.2.0', html: '1.2.0', kodikas: '1.2.0' });
  assert.ok(n304 > 0, 'η cache του browser ήταν ανοιχτή: όσα δεν άλλαξαν απαντήθηκαν με 304');
});

test('μάρτυρας: με max-age η απλή ανανέωση αφήνει παλιό κώδικα', EPILOGES, async () => {
  assert.equal((await meAnaneosi('max-age=3600')).kodikas, '1.1.0');
});
