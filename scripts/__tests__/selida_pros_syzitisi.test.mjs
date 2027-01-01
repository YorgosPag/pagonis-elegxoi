// Η ΑΛΗΘΙΝΗ σελίδα «Προς συζήτηση» (public/syzitisi.html) σε Chromium, με φτιαχτό περιεχόμενο και ψεύτικο Firebase: το HTML τρέχει μόνο
// μέσα στο πλαίσιό του, δεν φτάνει τη σελίδα, τη μνήμη ή το δίκτυο· χωρίς σελίδα και αλλοιωμένο δίνουν μήνυμα· κινητό.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { kleidiFyllou } from '../../public/fyllo_vasis.js';
import { anoixeSelida, vresChromium } from './selida_chromium.mjs';

const PUBLIC = fileURLToPath(new URL('../../public', import.meta.url));
const HTML = readFileSync(`${PUBLIC}/syzitisi.html`, 'utf8');
const EPILOGES = { timeout: 180_000, skip: !vresChromium() && !process.env.CI && 'δεν υπάρχει Chromium σε αυτόν τον υπολογιστή' };
const sha256 = x => createHash('sha256').update(x).digest('hex');

// δοκιμάζει ό,τι δεν πρέπει να μπορεί, και απαντά με μήνυμα σε όποιον ρωτήσει
const SELIDA = `<!doctype html><html lang="el"><head><meta charset="utf-8"><title>Μέσα</title><style>body{background:rgb(1,2,3)}</style></head><body><h1>Δοκιμή</h1><script>
const dokimi = async f => { try { await f(); return 'ΠΕΡΑΣΕ'; } catch { return 'κόπηκε'; } };
addEventListener('message', async e => {
  const goneas = await dokimi(() => { parent.document.body.dataset.kako = 1; }), mnimi = await dokimi(() => localStorage.length), diktyo = await dokimi(() => fetch(e.data + '/kako-fetch'));
  const eikona = await new Promise(r => { const i = new Image(); i.onload = () => r('ΠΕΡΑΣΕ'); i.onerror = () => r('κόπηκε'); i.src = e.data + '/kako-eikona.png'; });
  const kanoniki = await new Promise(r => { const i = new Image(); i.onload = () => r('φάνηκε'); i.onerror = () => r('ΟΧΙ'); i.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; });
  parent.postMessage({ goneas, mnimi, diktyo, eikona, kanoniki, titlos: document.querySelector('h1').textContent, fonto: getComputedStyle(document.body).backgroundColor, compat: document.compatMode, ypsos: innerHeight }, '*');
});</script></body></html>`;
const fyllo = (id, mesa, alla = {}) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${mesa}<rect width="1" height="1"/></svg>`, sha = sha256(svg);
  return { s: { id, eidos: 'apeikonisi_3d', kodikos: 'Δ-1', onoma: 'Σελίδα <b>δοκιμής</b>', katastasi: 'proxeiro', pigi: 'συνθετικό', arxeio: `${id}.svg`, sha256: sha, bytes: Buffer.byteLength(svg), ...alla },
    k: kleidiFyllou(sha), e: { sha, svg: gzipSync(svg).toString('base64') } };
};
const metadata = (html, sha = sha256(html)) => `<metadata id="selida-html" data-sha256="${sha}">${gzipSync(html).toString('base64')}</metadata>`;

test('σελίδα προς συζήτηση: απομονωμένη, χωρίς δίκτυο, μήνυμα όταν λείπει ή αλλοιώθηκε, κινητό', EPILOGES, async () => {
  const fylla = [fyllo('kali', metadata(SELIDA)), fyllo('xoris', ''), fyllo('kaki', metadata(SELIDA, 'a'.repeat(64)))];
  const json = JSON.stringify({ v: 1, sxedia: fylla.map(f => f.s) });
  const vasi = { 'sxedia/dokimi/index': { sha: sha256(json), json }, ...Object.fromEntries(fylla.map(f => [`sxedia/dokimi/${f.k}`, f.e])) };
  const s = await anoixeSelida({ publicRiza: PUBLIC, vasi, allagi: (d, k) => (d === '/index.html' ? HTML : k) });
  const eikona = async onoma => { if (process.env.EIKONA) writeFileSync(`${process.env.EIKONA}${onoma}.png`, await s.eikona()); };
  try {
    const origin = await s.trexe('return location.origin;');
    const pigaine = async (q, synthiki) => {
      await s.cdp('Page.navigate', { url: `${origin}/syzitisi.html${q}` });
      await s.perimene(`location.pathname === '/syzitisi.html' && location.search === ${JSON.stringify(q)} && (${synthiki})`, synthiki);
    };
    // η σελίδα του πλαισίου απαντά μόνο αφού φορτωθεί, και το Chromium της δίνει το μέγεθός της λίγο μετά (ως τότε innerHeight 0):
    // ξαναρωτά ως την απάντηση με μέγεθος. Πλαίσιο που δεν παίρνει ποτέ ύψος = καμία απάντηση = αποτυχία.
    const rota = () => s.trexe(`const f = document.querySelector('#selida iframe'); return new Promise(r => {
      const t = setInterval(() => f.contentWindow.postMessage(location.origin, '*'), 200);
      addEventListener('message', e => { if (e.source !== f.contentWindow || !e.data.ypsos) return; clearInterval(t); r({ ...e.data, proeleysi: e.origin, sandbox: f.getAttribute('sandbox') }); }); });`);
    const mesa = `document.getElementById('eisodos')?.hidden && document.body.dataset.provoli === 'selida'`;
    const keno = `document.getElementById('eisodos')?.hidden && document.body.dataset.provoli === 'keno'`;

    await pigaine('?ergo=dokimi&selida=kali', mesa);
    const { ypsos, ...a } = await rota();
    assert.deepEqual(a, { goneas: 'κόπηκε', mnimi: 'κόπηκε', diktyo: 'κόπηκε', eikona: 'κόπηκε', kanoniki: 'φάνηκε', titlos: 'Δοκιμή', fonto: 'rgb(1, 2, 3)', compat: 'CSS1Compat',
      proeleysi: 'null', sandbox: 'allow-scripts allow-popups allow-popups-to-escape-sandbox' });
    assert.ok(ypsos > 900, `ύψος ${ypsos}`);
    assert.deepEqual(s.zitithikan.filter(p => p.startsWith('/kako')), [], 'κανένα αίτημα από το πλαίσιο δεν έφτασε στον server');
    assert.deepEqual(await s.trexe(`return [document.body.dataset.kako ?? null, document.title, document.querySelector('iframe').title, document.querySelectorAll('b').length];`),
      [null, 'Σελίδα <b>δοκιμής</b>', 'Σελίδα <b>δοκιμής</b>', 0]);
    await eikona('1400');

    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 1, mobile: true });
    assert.deepEqual(await s.trexe(`const p = document.querySelector('iframe').getBoundingClientRect(), k = document.getElementById('kelyfos').getBoundingClientRect();
      return [p.left, p.right, p.bottom, p.top === k.bottom, document.documentElement.scrollWidth, document.documentElement.scrollHeight];`), [0, 320, 640, true, 320, 640]);
    await eikona('320');
    await s.cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false });

    for (const q of ['?ergo=dokimi&selida=xoris', '?ergo=dokimi&selida=leipei', '?ergo=dokimi', '?ergo=adeio&selida=kali']) {
      await pigaine(q, keno);
      assert.deepEqual(await s.trexe(`return [document.querySelectorAll('iframe').length, document.getElementById('keno').getClientRects().length > 0];`), [0, true], q);
    }
    await pigaine('?ergo=dokimi&selida=kaki', `/sha256/.test(document.getElementById('eisodos-minima')?.textContent)`);
    assert.equal(await s.trexe(`return document.querySelectorAll('iframe').length;`), 0, 'αλλοιωμένη: τίποτα δεν φαίνεται');
  } finally { await s.kleise(); }
});
