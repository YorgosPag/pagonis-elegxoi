// «Ποιότητα 3D»: ο viewer ζητά τη μνήμη της σελίδας όταν ανοίγει, και καμία σελίδα δεν φορτώνει module του 3D γι' αυτήν πριν ζητηθεί.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { Gegonota } from '../../public/v3/gegonota.js';

const PUBLIC = fileURLToPath(new URL('../../public/', import.meta.url));

test('ο viewer διαβάζει και γράφει στη μνήμη που δίνει το mnimi-selidas.js· χωρίς απάντηση κρατά την επιλογή μόνος του', async () => {
  const apothiki = new Map([['v3-poiotita', JSON.stringify({ epilogi: 'pliris', katigoria: null, dokimastike: false })]]);
  const prin = { document: globalThis.document, window: globalThis.window };
  globalThis.document = new EventTarget();
  globalThis.window = { localStorage: { getItem: k => apothiki.get(k) ?? null, setItem: (k, v) => apothiki.set(k, v) } };
  try {
    await import('../../public/mnimi-selidas.js');
    const { poiotita3d } = await import('../../public/v3/poiotita3d.js');
    const neos = canvas => poiotita3d({ canvas, idx: { orofoi: [] }, oratoi: () => [], ev: new Gegonota(), emfanisi: { efarmogi() {} }, katastrafike: () => false,
      renderer: { getContext: () => ({ getExtension: () => null, getParameter: () => 'Κάρτα' }) } }, { pyrines: 8 });
    const v = neos(globalThis.document);   // στη σελίδα το γεγονός ανεβαίνει από τον καμβά στο έγγραφο
    assert.equal(v.katigoria, 'pliris');
    v.api('elafria');
    assert.equal(JSON.parse(apothiki.get('v3-poiotita')).epilogi, 'elafria');
    const xoris = neos(new EventTarget());
    assert.equal(xoris.katigoria, 'kanoniki');
    assert.equal(xoris.api('pliris').katigoria, 'pliris');
    assert.equal(JSON.parse(apothiki.get('v3-poiotita')).epilogi, 'elafria');
  } finally { Object.assign(globalThis, prin); }
});

test('οι φορτωτές των τριών σελίδων δεν φορτώνουν στην εκκίνηση ούτε την «Ποιότητα 3D» ούτε τον πυρήνα', () => {
  for (const f of ['fortotis.js', 'meleti-fortotis.js', 'kataskevi-fortotis.js']) {
    const ola = new Set(), oura = [join(PUBLIC, f)];
    for (let a; (a = oura.pop());) {
      if (ola.has(a)) continue; ola.add(a);
      for (const [, x] of readFileSync(a, 'utf8').matchAll(/^\s*(?:import|export)\b[^'"(]*?(?:from\s+)?['"](\.{1,2}\/[^'"]+)['"]/gm)) { const p = join(dirname(a), x); if (existsSync(p)) oura.push(p); }
    }
    assert.ok(ola.size > 3, f);
    assert.deepEqual([...ola].filter(a => /[\\/](poiotita3d|proypologismos|grafika_logismikou|pyrinas)\.js$/.test(a)), [], f);
  }
});
