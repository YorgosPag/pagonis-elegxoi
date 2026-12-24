// ΣΕΛ-MOD-06 (#104, βήμα 6): το public/v3/episkopisi.js φτιάχνει ΑΚΡΙΒΩΣ το HTML που γράφουν τα overview() / ovsum() της σελίδας
// στο #ovt / #ovsum. Strangler fig: όσο ζουν και οι δύο εκδοχές, το τεστ τις συγκρίνει· όταν η σελίδα κάνει import, μένει το module.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { grammiSynopsis, pinakasEpiskopisis } from '../../public/v3/episkopisi.js';

const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
const grammi = n => SELIDA.match(new RegExp(`^const ${n} = .*;(?=\\s*(//.*)?$)`, 'm'))?.[0] ?? null;
const synartisi = n => SELIDA.match(new RegExp(`^function ${n}\\(\\) \\{\\n[\\s\\S]*?\\n\\}$`, 'm'))?.[0] ?? null;

/** Τα overview / ovsum της σελίδας, με $ που κρατά ό,τι γράφεται στο innerHTML· null όταν η σελίδα πάψει να τα ορίζει. */
function tisSelidas() {
  const k = ['esc', 'STN', 'C', 'vk', 'V'].map(grammi), f = ['overview', 'ovsum'].map(synartisi);
  if ([...k, ...f].some(x => x === null)) return null;
  return new Function('E', 'CH', 'st', `const grafei = {}, $ = s => (grafei[s] ??= {innerHTML: ''});\n${k.join('\n')}\n${f.join('\n')}
    return { overview: () => (overview(), grafei['#ovt'].innerHTML), ovsum: () => (ovsum(), grafei['#ovsum'].innerHTML) };`);
}

const E = {orofoi: [{f: 0, name: 'Ισόγειο'}, {f: 1, name: '1ος & <πάνω>'}, {f: 2, name: '2ος'}]};
const CH = [
  {id: 'dom', syntomo: 'Δόμηση', defv: 'a', V: {
    a: {plot: {st: 'ok', badge: '412 / 420 m²'}, orofoi: {0: {st: 'warn', badge: 'Εμβαδό "x"'}, 1: {st: 'fail'}}},
    b: {orofoi: {2: {st: 'info', badge: 'i'}}}}},
  {id: 'yps', syntomo: 'Ύψος <h>', defv: 'm', V: {m: {plot: 'warn', orofoi: {0: {st: 'άγνωστο', badge: '?'}}}}},
];
const KATASTASEIS = [
  {f: 0, c: 'dom', v: {}, on: {}},
  {f: 1, c: 'dom', v: {dom: 'b'}, on: {}},
  {f: 2, c: 'yps', v: {}, on: {}},
  {f: 9, c: 'dom', v: {}, on: {}},
];

test('ίδιο HTML με τη σελίδα (public/index.html) σε κάθε κατάσταση', () => {
  const ftiaxe = tisSelidas();
  if (!ftiaxe) { assert.ok(/episkopisi\.js/.test(SELIDA), 'η σελίδα δεν τα ορίζει πια ⇒ πρέπει να κάνει import το module'); return; }
  for (const st of KATASTASEIS) {
    const S = ftiaxe(E, CH, st), x = {E, CH, st}, msg = JSON.stringify(st);
    assert.equal(pinakasEpiskopisis(x), S.overview(), msg);
    assert.equal(grammiSynopsis(x), S.ovsum(), msg);
  }
});

test('μονάδες: τρέχον κελί, διαφυγή, άγνωστη κατάσταση', () => {
  const x = {E, CH, st: KATASTASEIS[0]}, h = pinakasEpiskopisis(x);
  assert.match(h, /data-c="dom" data-f="0" aria-current="true"/);
  assert.match(h, /data-c="yps" data-f="0" aria-current="false"/);
  assert.match(h, /1ος &amp; &lt;πάνω&gt;/);
  assert.match(h, /class="s-άγνωστο"[^>]*><span class="ic">\?<\/span>/);
  assert.equal(grammiSynopsis({E, CH, st: KATASTASEIS[3]}),
    '<span class="chip s-ok">Οικόπεδο: 412 / 420 m²</span> <span class="chip s-na">: —</span>', 'όροφος εκτός λίστας');
});

test('καθαρό module: χωρίς DOM, μόνο σχετικά imports', () => {
  const kod = readFileSync(new URL('../../public/v3/episkopisi.js', import.meta.url), 'utf8');
  assert.doesNotMatch(kod, /\b(document|window|localStorage|innerHTML\s*=)/);
  for (const m of kod.matchAll(/^import .* from '([^']+)'/gm)) assert.ok(m[1].startsWith('./'), m[1]);
});
