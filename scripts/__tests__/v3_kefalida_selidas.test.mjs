// ΣΕΛ-MOD-08 (βήμα 8): το public/v3/kefalida_selidas.js φτιάχνει ΑΚΡΙΒΩΣ ό,τι γράφουν τα header / marks της σελίδας
// και η εγγραφή στο #checks. Strangler fig: όσο ζουν και οι δύο εκδοχές, το τεστ τις συγκρίνει· όταν η σελίδα κάνει import, μένει το module.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { meEntono } from './entono_selidas.mjs';
import { kefalidaSelidas, koumpiaElegxon, simataKartelon, simataOrofon } from '../../public/v3/kefalida_selidas.js';

const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
const grammi = n => SELIDA.match(new RegExp(`^const ${n} = .*;(?=\\s*(//.*)?$)`, 'm'))?.[0] ?? null;
const synartisi = (n, p = '') => SELIDA.match(new RegExp(`^function ${n}\\(${p}\\) \\{\\n[\\s\\S]*?\\n\\}$`, 'm'))?.[0] ?? null;
const CHECKS = /^\$\('#checks'\)\.innerHTML = .*;$/m;
const HASDATA = /^const hasData = .*\n  : .*;$/m;

/** header / marks / #checks της σελίδας με ψεύτικο DOM· null όταν η σελίδα πάψει να τα ορίζει. */
function tisSelidas() {
  const k = ['esc', 'md', 'STN', 'WR', 'SOVAROTITA', 'C', 'vk', 'V', 'FO', 'allLayers', 'isOn', 'layerOf', 'worst', 'dot'].map(n => grammi(n));
  const hd = SELIDA.match(HASDATA)?.[0] ?? null, ch = SELIDA.match(CHECKS)?.[0] ?? null;
  const f = [synartisi('simataSynopsis', 'v'), synartisi('header'), synartisi('marks')];
  if ([...k, hd, ch, ...f].some(x => x === null)) return null;
  return new Function('E', 'K', 'CH', 'st', `
    const grafei = {}, X = {}, EPL = null, KMM = null, KMO = [], $ = s => (grafei[s] ??= {innerHTML: '', textContent: '', style: {}});
    const orofoi = E.orofoi.map(o => ({dataset: {f: String(o.f)}, innerHTML: '—'})), kartela = {};
    const document = {
      querySelectorAll: s => s === '#floors button' ? orofoi : [],
      querySelector: s => { const t = /data-t="(\\w+)"/.exec(s)[1]; return {querySelectorAll: () => [], insertAdjacentHTML: (_, h) => { kartela[t] = h; }}; },
    };
${k.join('\n')}\n${hd}\n${f.join('\n')}\n${ch}
    return { grafei, header: () => (header(), grafei), marks: () => (marks(), {orofoi: orofoi.map(b => b.innerHTML), kartela}) };`);
}

const E = {orofoi: [{f: 0, name: 'Ισόγειο'}, {f: 1, name: '1ος & <πάνω>'}, {f: 2, name: '2ος'}]};
const K = {floors: {0: {base: [1]}}, layers: [{id: 'base', name: 'Υπόβαθρο', sw: '#ccc', key: 'u'}, {id: 'keno', name: 'Κενό', data: 'tipota'}]};
const CH = [
  {id: 'dom', syntomo: 'Δόμηση', titlos: 'Συντελεστής "δόμησης"', defv: 'a',
    ekdoxes: [{k: 'a', name: 'Μελέτη', desc: 'Η <μελέτη>'}, {k: 'b', name: 'Άδεια', desc: 'Άδεια'}],
    layers: [{id: 'ak', name: 'Χώροι <α>', sw: 'red', key: 'x', z: 2}, {id: 'nt', name: 'Σημειώσεις', off: 1}],
    V: {
      a: {headline: 'Δόμηση **412** · δεύτερο', subline: 'Υπότιτλος', plot: {st: 'ok', badge: '412 / 420'},
        orofoi: {0: {st: 'warn', badge: 'Εμβαδό', items: {ak: [1]}, lista: {items: [{st: 'fail'}, {st: 'warn'}, {st: 'fail'}]}}, 1: {st: 'fail', items: {nt: [1]}}}},
      b: {headline: 'Άδεια', orofoi: {2: {st: 'ok', items: {}}}}}},
  {id: 'yps', syntomo: 'Ύψος <h>', titlos: 'Ύψος', defv: 'm', layers: [], V: {m: {orofoi: {}}}},
];
const KATASTASEIS = [
  {f: 0, c: 'dom', v: {}, on: {}},
  {f: 1, c: 'dom', v: {dom: 'b'}, on: {ak: false, nt: true}},
  {f: 2, c: 'dom', v: {dom: 'zzz'}, on: {base: false}},
  {f: 0, c: 'yps', v: {}, on: {}},
];

test('ίδιο περιεχόμενο με τη σελίδα (public/index.html) σε κάθε κατάσταση', () => {
  const ftiaxe = tisSelidas();
  if (!ftiaxe) { assert.ok(/kefalida_selidas\.js/.test(SELIDA), 'η σελίδα δεν τα ορίζει πια ⇒ πρέπει να κάνει import το module'); return; }
  for (const st of KATASTASEIS) {
    const x = {E, K, CH, st}, msg = JSON.stringify(st);
    const S = ftiaxe(E, K, CH, st), g = S.header(), h = kefalidaSelidas(x);
    assert.equal(h.synopsi, meEntono(g['#find'].innerHTML), msg);
    assert.equal(h.protasi, meEntono(g['#fpar'].innerHTML), msg);
    assert.equal(h.ypotitlos, g['#made'].textContent, msg);
    assert.equal(h.pigi, g['#src'].innerHTML, msg);
    assert.equal(h.pigi ? '' : 'none', g['#src'].style.display, msg);
    assert.equal(h.epipeda, g['#layers'].innerHTML, msg);
    assert.equal(koumpiaElegxon(CH), g['#checks'].innerHTML, msg);
    assert.equal(koumpiaElegxon(CH.slice(1)), ftiaxe(E, K, CH.slice(1), {...st, c: 'yps'}).grafei['#checks'].innerHTML, msg);
    const m = ftiaxe(E, K, CH, st).marks(), so = simataOrofon(x), sk = simataKartelon(x);
    assert.deepEqual(E.orofoi.map(o => so[o.f]), m.orofoi, msg);
    assert.deepEqual(sk, m.kartela, msg);
  }
});

test('μονάδες: πηγή, επίπεδα, σήματα', () => {
  const x = {E, K, CH, st: {f: 0, c: 'dom', v: {}, on: {}}};
  const h = kefalidaSelidas(x);
  assert.ok(h.pigi.includes('data-v="a" aria-pressed="true"') && h.pigi.includes('Η &lt;μελέτη&gt;'));
  assert.equal(kefalidaSelidas({...x, st: {...x.st, c: 'yps'}}).pigi, '');
  assert.ok(h.epipeda.includes('Χώροι &lt;α&gt;') && !h.epipeda.includes('Κενό'));
  assert.ok(simataOrofon(x)[1].startsWith('1ος &amp; &lt;πάνω&gt; <kbd>1</kbd><span class="dot d-fail"'));
  assert.ok(simataKartelon(x).li.includes('2 · Δεν περνά'));
  assert.ok(koumpiaElegxon(CH).includes('Ύψος &lt;h&gt;'));
});

test('καθαρό: χωρίς DOM, δεν αλλάζει το πλαίσιο', () => {
  const k = readFileSync(new URL('../../public/v3/kefalida_selidas.js', import.meta.url), 'utf8');
  assert.doesNotMatch(k, /\b(document|window|localStorage)\b/);
  const x = {E, K, CH, st: {f: 1, c: 'dom', v: {dom: 'b'}, on: {}}}, prin = JSON.stringify(x);
  kefalidaSelidas(x); koumpiaElegxon(CH); simataOrofon(x); simataKartelon(x);
  assert.equal(JSON.stringify(x), prin);
});
