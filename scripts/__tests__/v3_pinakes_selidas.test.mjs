// ΣΕΛ-MOD-07 (#104, βήμα 7): το public/v3/pinakes_selidas.js φτιάχνει ΑΚΡΙΒΩΣ ό,τι γράφουν τα table() / table2() / slist() /
// info() / totals() της σελίδας. Strangler fig: όσο ζουν και οι δύο εκδοχές, το τεστ τις συγκρίνει· όταν η σελίδα κάνει import, μένει το module.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { meEntono } from './entono_selidas.mjs';
import { listaOrofou, pinakas2, pinakasOrofou, plaisioEpilogis, synola } from '../../public/v3/pinakes_selidas.js';

const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
const grammi = n => SELIDA.match(new RegExp(`^const ${n} = .*;(?=\\s*(//.*)?$)`, 'm'))?.[0] ?? null;
const synartisi = n => SELIDA.match(new RegExp(`^function ${n}\\(\\) \\{\\n[\\s\\S]*?\\n\\}$`, 'm'))?.[0] ?? null;
const ITEMS = /^function items\(lid\) \{.*\}$/m;

/** Οι πέντε συναρτήσεις της σελίδας, με $ που κρατά ό,τι γράφεται· null όταν η σελίδα πάψει να τις ορίζει. */
function tisSelidas() {
  const k = ['esc', 'md', 'fmt', 'chip', 'STN', 'C', 'vk', 'V', 'FO'].map(grammi), it = SELIDA.match(ITEMS)?.[0] ?? null;
  const f = ['table', 'table2', 'slist', 'info', 'totals'].map(synartisi);
  if ([...k, it, ...f].some(x => x === null)) return null;
  return new Function('E', 'K', 'CH', 'st', `const grafei = {}, X = {}, $ = s => (grafei[s] ??= {innerHTML: '', textContent: '', style: {}, dataset: {}});
${k.join('\n')}\n${it}\n${f.join('\n')}
    const pare = s => grafei[s] || {innerHTML: '', textContent: '', style: {}, dataset: {}};
    return { grafei, table: () => (table(), pare), table2: () => (table2(), pare), slist: () => (slist(), pare),
             info: () => (info(), pare('#info').innerHTML), totals: () => (totals(), pare('#tot').innerHTML) };`);
}

const E = {orofoi: [{f: 0, name: 'Ισόγειο'}, {f: 1, name: '1ος & <πάνω>'}]};
const K = {floors: {}, layers: []};
const CH = [
  {id: 'dom', syntomo: 'Δόμηση', defv: 'a', nomos: {n1: 'ΝΟΚ άρθρο 12 <δόμηση>'}, koina: {0: {ak: [{i: {t: 'Κοινό', l: []}}]}}, V: {
    a: {synola: {intro: 'Σύνολα **οικοπέδου**', groups: [{t: 'Δόμηση', bars: [
        {k: 'Δ', v: 412.5, lim: 420, max: 500, show: '412,5 / 420', note: 'όριο "Σ.Δ."'},
        {k: 'Κ', v: 260, lim: 240, max: 300, show: '260 / 240'}]}]},
      orofoi: {
        0: {tab: {cols: ['Χώρος', 'm²'], rows: [['Σαλόνι <α>', 23.456], ['Σύνολο', 0]]},
            tab2: {t: 'Ανά διαμέρισμα', intro: 'Εισαγωγή', cols: ['Δ', 'm²'], rows: [['Α1', 70.1], ['Α2', 65]], sel: [['ak', 0]], gr: [null, 'Α-2']},
            lista: {t: 'Λίστα', intro: 'Μία', items: [{a: 'Α1', m: '12 m²', st: 'ok', c: 'εντάξει'}, {a: 'Α2 & β', m: '—', st: 'fail', c: 'όχι'}]},
            items: {ak: [{i: {t: 'Δωμάτιο <1>', st: 'warn', l: ['Εμβαδό **9 m²**'], n: ['n1', 'n9']}}, {}]}},
        1: {tab: {cols: ['Α'], rows: []}, lista: {t: 'Άδεια', items: []}}}}}},
  {id: 'yps', syntomo: 'Ύψος', defv: 'm', selectHint: 'Διάλεξε <κάτι>', V: {m: {orofoi: {}}}},
];
const KATASTASEIS = [
  {f: 0, c: 'dom', v: {}, on: {}},
  {f: 0, c: 'dom', v: {}, on: {}, sel: {k: 'ak', i: 1}},
  {f: 0, c: 'dom', v: {}, on: {}, sel: {k: 'ak', i: 0}},
  {f: 0, c: 'dom', v: {}, on: {}, sel: {k: 'ak', i: 7}},
  {f: 1, c: 'dom', v: {}, on: {}},
  {f: 9, c: 'yps', v: {}, on: {}},
  {f: 0, c: 'yps', v: {}, on: {}, sel: {k: 'ak', i: 0}},
];

test('ίδιο περιεχόμενο με τη σελίδα (public/index.html) σε κάθε κατάσταση', () => {
  const ftiaxe = tisSelidas();
  if (!ftiaxe) { assert.ok(/pinakes_selidas\.js/.test(SELIDA), 'η σελίδα δεν τις ορίζει πια ⇒ πρέπει να κάνει import το module'); return; }
  for (const st of KATASTASEIS) {
    const x = {E, K, CH, st}, msg = JSON.stringify(st);
    const S = ftiaxe(E, K, CH, st);
    const p = S.table(), po = pinakasOrofou(x);
    assert.equal(po.titlos, p('#fth').textContent, msg);
    assert.equal(po.html, p('#ftab').innerHTML, msg);
    const S2 = ftiaxe(E, K, CH, st), p2 = S2.table2(), t2 = pinakas2(x);
    assert.equal(t2 ? '' : 'none', p2('#t2card').style.display, msg);
    if (t2) { assert.equal(t2.titlos, p2('#t2h').textContent, msg); assert.equal(t2.eisagogi, p2('#t2in').textContent, msg); assert.equal(t2.html, p2('#ftab2').innerHTML, msg); }
    const S3 = ftiaxe(E, K, CH, st), p3 = S3.slist(), L = listaOrofou(x);
    assert.equal(L ? '' : 'none', p3('#lcard').style.display, msg);
    if (L) { assert.equal(L.titlos, p3('#lth').textContent, msg); assert.equal(L.eisagogi, p3('#lin').textContent, msg); assert.equal(L.html, p3('#slist').innerHTML, msg); }
    assert.equal(plaisioEpilogis(x), meEntono(ftiaxe(E, K, CH, st).info()), msg);
    assert.equal(synola(x), meEntono(ftiaxe(E, K, CH, st).totals()), msg);
  }
});

test('μονάδες: escaping, αριθμοί, κενές περιπτώσεις', () => {
  const x = {E, K, CH, st: {f: 0, c: 'dom', v: {}, on: {}, sel: {k: 'ak', i: 1}}};
  assert.ok(pinakasOrofou(x).html.includes('Σαλόνι &lt;α&gt;'));
  assert.ok(pinakasOrofou(x).html.includes('23,46'));
  assert.equal(pinakasOrofou({...x, st: {...x.st, f: 9}}).titlos, 'Όροφος');
  assert.ok(pinakas2(x).html.includes('data-gr="Α-2"'));
  assert.equal(pinakas2({...x, st: {...x.st, f: 1}}), null);
  assert.ok(listaOrofou({...x, st: {...x.st, f: 1}}).html.includes('Κανένας'));
  assert.equal(listaOrofou({...x, st: {...x.st, c: 'yps'}}), null);
  const info = plaisioEpilogis(x);
  assert.ok(info.includes('Δωμάτιο &lt;1&gt;') && info.includes('<b class="k-entono">9 m²</b>') && info.includes('ΝΟΚ άρθρο 12 &lt;δόμηση&gt;') && info.includes('<li>n9</li>'));
  assert.ok(synola(x).includes('fil over'));
  assert.ok(synola({...x, st: {...x.st, c: 'yps'}}).includes('Χωρίς σύνολα'));
});

test('καθαρό: χωρίς DOM, δεν αλλάζει το πλαίσιο', () => {
  const k = readFileSync(new URL('../../public/v3/pinakes_selidas.js', import.meta.url), 'utf8');
  assert.doesNotMatch(k, /\b(document|window|localStorage)\b/);
  const x = {E, K, CH, st: {f: 0, c: 'dom', v: {}, on: {}, sel: {k: 'ak', i: 0}}}, prin = JSON.stringify(x);
  pinakasOrofou(x); pinakas2(x); listaOrofou(x); plaisioEpilogis(x); synola(x);
  assert.equal(JSON.stringify(x), prin);
});
