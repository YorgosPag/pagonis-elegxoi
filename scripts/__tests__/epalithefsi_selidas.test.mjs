// ΣΥΓΧ-ΕΠΑΛ-01 (#423): επαλήθευση της ζωντανής σελίδας με ΨΕΥΤΙΚΟ fetch· καμία σύνδεση, κανένα αρχείο του έργου.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';

import { ZONTANI, diefthynsi, epalitheseSelida } from '../epalithefsi_selidas.mjs';

const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true }); });

function public_(arxeia) {
  const f = mkdtempSync(join(tmpdir(), 'epal-'));
  fakeloi.push(f);
  for (const [a, k] of Object.entries(arxeia)) writeFileSync(join(f, a), k);
  return f;
}

/** Ψεύτικο fetch: σελίδες ανά διαδρομή (χωρίς παραμέτρους)· σημειώνει τις κλήσεις. */
function pseytikoFetch(selides) {
  const kliseis = [];
  const fn = async (url, epiloges) => {
    kliseis.push({ url, epiloges });
    const s = selides[new URL(url).pathname];
    if (s instanceof Error) throw s;
    if (s === undefined) return new Response('δεν βρέθηκε', { status: 404 });
    return new Response(s, { status: 200 });
  };
  fn.kliseis = kliseis;
  return fn;
}

describe('ΣΥΓΧ-ΕΠΑΛ-01 (#423): η ζωντανή σελίδα κρίνει αν ανέβηκαν', () => {
  test('ίδια index.html και meleti.html → ok, και τα δύο ελέγχθηκαν', async () => {
    const publicDir = public_({ 'index.html': '<html>α</html>', 'meleti.html': '<html>μ</html>' });
    const fetchFn = pseytikoFetch({ '/': '<html>α</html>', '/meleti.html': '<html>μ</html>' });
    const r = await epalitheseSelida({ fetchFn, publicDir });
    assert.equal(r.ok, true, r.logos);
    assert.equal(r.elegxthikan.length, 2);
    assert.equal(fetchFn.kliseis.length, 2);
    for (const { url, epiloges } of fetchFn.kliseis) {
      assert.ok(url.startsWith(ZONTANI));
      assert.match(url, /[?&]epalithefsi=\d+/);           // παράκαμψη κάθε ενδιάμεσης μνήμης
      assert.equal(epiloges.cache, 'no-store');
      assert.equal(epiloges.method ?? 'GET', 'GET');       // μόνο ανάγνωση
    }
  });

  test('διαφορετικό sha (π.χ. παλιά σελίδα) → αποτυχία με σαφή λόγο', async () => {
    const publicDir = public_({ 'index.html': 'νέα', 'meleti.html': 'μ' });
    const r = await epalitheseSelida({ fetchFn: pseytikoFetch({ '/': 'παλιά', '/meleti.html': 'μ' }), publicDir });
    assert.equal(r.ok, false);
    assert.match(r.logos, /^index\.html: η ζωντανή σελίδα διαφέρει/);
  });

  test('διαφέρει μόνο το meleti.html → αποτυχία', async () => {
    const publicDir = public_({ 'index.html': 'α', 'meleti.html': 'νέα' });
    const r = await epalitheseSelida({ fetchFn: pseytikoFetch({ '/': 'α', '/meleti.html': 'παλιά' }), publicDir });
    assert.equal(r.ok, false);
    assert.match(r.logos, /^meleti\.html: η ζωντανή σελίδα διαφέρει/);
  });

  test('αποτυχία δικτύου → αποτυχία (όχι σφάλμα που ξεφεύγει)', async () => {
    const publicDir = public_({ 'index.html': 'α' });
    const r = await epalitheseSelida({ fetchFn: pseytikoFetch({ '/': new TypeError('fetch failed') }), publicDir });
    assert.equal(r.ok, false);
    assert.match(r.logos, /index\.html: η λήψη απέτυχε \(fetch failed\)/);
  });

  test('HTTP 404 / 500 → αποτυχία', async () => {
    const publicDir = public_({ 'index.html': 'α', 'meleti.html': 'μ' });
    const r = await epalitheseSelida({ fetchFn: pseytikoFetch({ '/': 'α' }), publicDir });
    assert.equal(r.ok, false);
    assert.equal(r.logos, 'meleti.html: HTTP 404');
  });

  test('χωρίς meleti.html στο public/ (έργο χωρίς μελέτες) → ελέγχεται μόνο το index.html', async () => {
    const publicDir = public_({ 'index.html': 'α' });
    const fetchFn = pseytikoFetch({ '/': 'α' });
    const r = await epalitheseSelida({ fetchFn, publicDir });
    assert.equal(r.ok, true, r.logos);
    assert.equal(fetchFn.kliseis.length, 1);
  });

  test('κανένα αρχείο στο public/ → αποτυχία, όχι ψεύτικη επιτυχία', async () => {
    const r = await epalitheseSelida({ fetchFn: pseytikoFetch({}), publicDir: public_({}) });
    assert.equal(r.ok, false);
  });

  test('διευθύνσεις: index.html = ρίζα, meleti.html = /meleti.html', () => {
    assert.equal(diefthynsi('index.html', ZONTANI, 7), `${ZONTANI}?epalithefsi=7`);
    assert.equal(diefthynsi('meleti.html', ZONTANI, 7), `${ZONTANI}meleti.html?epalithefsi=7`);
  });
});
