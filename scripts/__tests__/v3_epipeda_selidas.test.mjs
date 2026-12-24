// ΣΕΛ-MOD-05 (#104, βήμα 5): το public/v3/epipeda_selidas.js δίνει ΑΚΡΙΒΩΣ ό,τι και τα C / vk / V / FO / hasData / allLayers /
// isOn / layerOf / items / ypIds της σελίδας ελέγχων, με την κατάσταση (E, K, CH, st) ως ρητό πλαίσιο αντί για καθολικές.
// Strangler fig: όσο ζουν και οι δύο εκδοχές, το τεστ τις συγκρίνει· όταν η σελίδα κάνει import, μένει μόνο το module.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as M from '../../public/v3/epipeda_selidas.js';

const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
const ONOMATA = ['C', 'vk', 'V', 'FO', 'hasData', 'allLayers', 'isOn', 'layerOf', 'ypIds'];

/** Οι ορισμοί της σελίδας, κλεισμένοι σε (E, K, CH, st)· null όταν η σελίδα πάψει να τους έχει. */
function tisSelidas() {
  const k = ONOMATA.map(n => SELIDA.match(new RegExp(`^const ${n} = .*;(?=\\s*(//.*)?$)`, 'm'))?.[0] ?? null);
  const it = SELIDA.match(/^function items\(lid\) \{.*\}$/m)?.[0] ?? null;
  const hd = SELIDA.match(/^const hasData = .*\n  : .*;$/m)?.[0] ?? null;
  if (it === null || hd === null) return null;
  const kodikas = k.map((x, i) => ONOMATA[i] === 'hasData' ? hd : x);
  if (kodikas.some(x => x === null)) return null;
  return new Function('E', 'K', 'CH', 'st', `${kodikas.join('\n')}\n${it}\nreturn { ${ONOMATA.join(', ')}, items };`);
}

// Μικρό έργο: 3 όροφοι (ο 2 χωρίς υπόβαθρο), κοινά επίπεδα με / χωρίς δεδομένα, δύο έλεγχοι με εκδοχές.
const E = {orofoi: [{f: 0, name: 'Ισόγειο'}, {f: 1, name: '1ος'}, {f: 2, name: '2ος'}]};
const K = {
  floors: {0: {toix: [1, 2], ypo: [1]}, 1: {toix: [3]}},
  layers: [{id: 'toix', z: 2}, {id: 'ypob', data: 'ypo', z: 1}, {id: 'adeio', z: 0}],
};
const CH = [
  {id: 'dom', defv: 'a', layers: [{id: 'emv', z: 5, off: 1}, {id: 'kal', z: 3}, {id: 'keno'}],
    koina: {0: {kal: ['k0']}},
    V: {a: {orofoi: {0: {items: {emv: ['e0'], kal: ['x0']}}, 1: {items: {emv: ['e1']}}}}, b: {orofoi: {1: {}}}}},
  {id: 'ypsos', defv: 'm', layers: [{id: 'yp', z: -1}], V: {m: {orofoi: {0: {items: {yp: ['y']}}}}}},
];
const KATASTASEIS = [
  {f: 0, c: 'dom', v: {}, on: {}},
  {f: 1, c: 'dom', v: {dom: 'b'}, on: {emv: true, toix: false}},
  {f: 1, c: 'dom', v: {dom: 'άγνωστη'}, on: {kal: false}},
  {f: 2, c: 'dom', v: {}, on: {}},
  {f: 0, c: 'ypsos', v: {dom: 'b'}, on: {yp: true}},
];
const IDS = ['toix', 'ypob', 'adeio', 'emv', 'kal', 'keno', 'yp', 'den-yparxei'];

test('ίδιο αποτέλεσμα με τη σελίδα (public/index.html) σε κάθε κατάσταση', () => {
  const ftiaxe = tisSelidas();
  if (!ftiaxe) { assert.ok(/epipeda_selidas\.js/.test(SELIDA), 'η σελίδα δεν τα ορίζει πια ⇒ πρέπει να κάνει import το module'); return; }
  for (const st of KATASTASEIS) {
    const S = ftiaxe(E, K, CH, st), x = {E, K, CH, st}, msg = JSON.stringify(st);
    assert.equal(M.C(x), S.C(), msg);
    for (const c of CH) {
      assert.equal(M.vk(c, x), S.vk(c), msg);
      assert.equal(M.V(c, x), S.V(c), msg);
      assert.deepEqual(M.FO(c, x), S.FO(c), msg);
    }
    assert.deepEqual(M.allLayers(x), S.allLayers(), msg);
    for (const l of [...K.layers, ...CH.flatMap(c => c.layers)]) {
      assert.equal(M.hasData({...l}, x), S.hasData({...l}), msg + l.id);
      assert.equal(M.hasData({sh: 1, ...l}, x), S.hasData({sh: 1, ...l}), msg + l.id);
      assert.equal(M.isOn(l, x), S.isOn(l), msg + l.id);
    }
    for (const id of IDS) {
      assert.deepEqual(M.layerOf(id, x), S.layerOf(id), msg + id);
      assert.deepEqual(M.items(id, x), S.items(id), msg + id);
    }
    assert.deepEqual(M.ypIds(x), S.ypIds(), msg);
  }
});

test('μονάδες: εκδοχή, επίπεδα, στοιχεία', () => {
  const x = {E, K, CH, st: KATASTASEIS[0]};
  assert.equal(M.vk(CH[0], {...x, st: KATASTASEIS[2]}), 'a', 'άγνωστη εκδοχή ⇒ προεπιλογή');
  assert.deepEqual(M.allLayers(x).map(l => l.id), ['ypob', 'toix', 'kal', 'emv'], 'μόνο με δεδομένα, κατά z');
  assert.equal(M.isOn({id: 'emv', off: 1}, x), false, 'l.off ⇒ σβηστό αρχικά');
  assert.deepEqual(M.items('kal', x), ['k0', 'x0'], 'πρώτα τα κοινά, μετά της εκδοχής');
  assert.deepEqual(M.FO(CH[0], {...x, st: KATASTASEIS[3]}), {items: {}}, 'όροφος χωρίς στοιχεία');
  assert.deepEqual(M.ypIds(x), [0, 1]);
});

test('καθαρό module: χωρίς DOM / localStorage, μόνο σχετικά imports, δεν αλλάζει το πλαίσιο', () => {
  const kod = readFileSync(new URL('../../public/v3/epipeda_selidas.js', import.meta.url), 'utf8');
  assert.doesNotMatch(kod, /\b(document|window|localStorage)\b/);
  for (const m of kod.matchAll(/^import .* from '([^']+)'/gm)) assert.ok(m[1].startsWith('./'), m[1]);
  const prin = JSON.stringify({E, K, CH, st: KATASTASEIS[1]});
  const x = structuredClone({E, K, CH, st: KATASTASEIS[1]});
  M.allLayers(x); M.items('emv', x); M.ypIds(x);
  assert.equal(JSON.stringify(x), prin);
});
