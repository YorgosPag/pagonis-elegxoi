// Σελίδα προς συζήτηση (ADR-0045): το HTML μέσα στο φύλλο, ο έλεγχός του, και το πλαίσιο που δεν φτάνει τη σύνδεση. Φτιαχτά δεδομένα.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { aitiaArnisisSvg } from '../../public/sxedia-koina.js';
import { CSP, SANDBOX, diavaseSelida, meCsp, plaisio, vresSelida } from '../../public/syzitisi-koina.js';

const sha256 = x => createHash('sha256').update(x).digest('hex');
const HTML = '<!doctype html><html lang="el"><head><title>Δοκιμή</title></head><body><p>Γειά</p><script>1</script></body></html>';
const b64 = h => gzipSync(h).toString('base64');
const svg = (mesa = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297">${mesa}<rect width="9" height="9"/></svg>`;
const metadata = ({ html = HTML, sha = sha256(html), soma = b64(html) } = {}) => `<metadata id="selida-html" data-sha256="${sha}">${soma}</metadata>`;

test('το HTML βγαίνει από το φύλλο ίδιο, και το φύλλο περνά τον έλεγχο SVG που ισχύει για όλα', async () => {
  const f = svg(metadata());
  assert.equal(aitiaArnisisSvg(f), null);
  assert.equal(await diavaseSelida(f), HTML);
  assert.equal(await diavaseSelida(svg(metadata({ soma: `\n${b64(HTML).replace(/(.{20})/g, '$1\n')}\n` }))), HTML, 'σπασμένες γραμμές');
});

test('φύλλο χωρίς σελίδα: null, ποτέ σφάλμα', async () => {
  assert.equal(await diavaseSelida(svg()), null);
  assert.equal(vresSelida(svg('<metadata id="allo">x</metadata><metadata>y</metadata>')), null);
});

test('αλλοιωμένο, λειψό, διπλό ή υπερβολικά μεγάλο: σφάλμα, ποτέ σελίδα', async () => {
  await assert.rejects(diavaseSelida(svg(metadata({ sha: 'a'.repeat(64) }))), /sha256/);
  await assert.rejects(diavaseSelida(svg(metadata({ soma: b64(HTML).slice(0, 40) }))), /sha256/);
  await assert.rejects(diavaseSelida(svg(metadata({ soma: '!!!' }))), /sha256/);
  await assert.rejects(diavaseSelida(svg(metadata({ sha: '' }))), /σωστά γραμμένη/);
  await assert.rejects(diavaseSelida(svg(metadata({ soma: ' ' }))), /σωστά γραμμένη/);
  await assert.rejects(diavaseSelida(svg(metadata() + metadata())), /σωστά γραμμένη/);
  await assert.rejects(diavaseSelida(svg(metadata({ html: 'α'.repeat(5000) })), { orio: 1000 }), /πολύ μεγάλη/);
});

test('το πλαίσιο δεν έχει ποτέ allow-same-origin, και το CSP μπαίνει πριν από κάθε άλλο στοιχείο', () => {
  assert.deepEqual(SANDBOX.split(' '), ['allow-scripts', 'allow-popups', 'allow-popups-to-escape-sandbox']);
  assert.match(CSP, /^default-src 'none';/);
  assert.doesNotMatch(CSP, /https?:|connect-src|\*/);
  assert.ok(meCsp(HTML).startsWith(`<!doctype html><meta http-equiv="Content-Security-Policy" content="${CSP}">`));
  const seira = [], doc = { createElement: tag => { assert.equal(tag, 'iframe'); return { setAttribute: (k, v) => seira.push([k, v]), set srcdoc(v) { seira.push(['srcdoc', v]); } }; } };
  assert.equal(plaisio(doc, HTML, 'Τίτλος').title, 'Τίτλος');
  assert.deepEqual(seira, [['sandbox', SANDBOX], ['referrerpolicy', 'no-referrer'], ['srcdoc', meCsp(HTML)]]);
});

test('ό,τι id ζητά ο φορτωτής υπάρχει στη σελίδα, και κανένα HTML δεν γράφεται έξω από το πλαίσιο', () => {
  const ana = f => readFileSync(new URL(`../../public/${f}`, import.meta.url), 'utf8');
  const ids = new Set([...ana('syzitisi.html').matchAll(/\sid="([^"]+)"/g)].map(m => m[1])), k = ana('syzitisi-fortotis.js');
  for (const [, id] of k.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.has(id), `λείπει το #${id}`);
  assert.doesNotMatch(k + ana('syzitisi-koina.js'), /innerHTML|insertAdjacentHTML|document\.write/);
});
