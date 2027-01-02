// Πίνακας ποσοστών, η προβολή (ADR-0035): οθόνη, CSV και xlsx από τον ίδιο ορισμό στηλών, και καμία οικονομική λέξη στον
// κώδικα της σελίδας. Χωρίς browser· η πραγματική σελίδα σε Chromium είναι στο selida_xiliosta.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { csvEpifaneion, kefalidaEpifaneion, leptomereiesEpifaneion, provoliEpifaneion, seiresEpifaneion, stilesEpifaneion, vimataEpifaneion } from '../../public/pososta.js';
import { FRASI_EPIFANEION, KATASTASEIS_EPIFANEION, oikonomika, onomaOrofoy } from '../../public/pososta-koina.js';
import { xlsxEpifaneion } from '../../public/pososta-xlsx.js';
import { diavaseParadoxes, ypologise } from '../pososta_ypologismos.mjs';
import { diavaseZip } from '../../public/v3/bcf_eisagogi.js';
import { AKINITA, ANAMENOMENA, PARADOXES, eisodos } from './pososta_fantastika.mjs';
import { FANTASTIKA } from './xiliosta_fantastika.mjs';

const META = { ekdosi: 'abc123', anevike: '27/12/26, 10:00' };
const bgale = (alla = {}, d = {}) => ypologise({ paradoxes: diavaseParadoxes({ ...structuredClone(PARADOXES), ...alla }), ...eisodos(d) });
const ellipis = () => bgale({}, { akinita: AKINITA.map(a => (a[0] === 'Υ-02' ? [a[0], a[1], [[1, null]], a[3]] : a)) });
const ell = s => s.replace('.', ',');

/** Ό,τι χρειάζεται η σελίδα από το DOM: μόνο createElement, append και textContent. */
function riza() {
  const doc = { createElement(tag) {
    const e = { tagName: tag, ownerDocument: doc, children: [], attrs: {}, dataset: {}, akroates: {}, className: '', textContent: '',
      setAttribute(k, v) { e.attrs[k] = v; }, append(...c) { e.children.push(...c); }, replaceChildren(...c) { e.children = c; }, addEventListener(t, f) { e.akroates[t] = f; } };
    return e;
  } };
  return doc.createElement('div');
}
const ola = e => [e, ...e.children.flatMap(ola)], keimeno = e => ola(e).map(x => x.textContent).filter(Boolean).join('\n');
const grammes = e => ola(e).filter(x => x.tagName === 'tr' && x.className !== 'xi-giati').map(tr => tr.children.map(c => [c, ...c.children].map(x => x.textContent).join('')));

test('οθόνη: κάθε ακίνητο μία φορά, σύνολα ορόφων, κτιρίων και γενικό, ίδιοι αριθμοί με το παράδειγμα', () => {
  const r = riza(), p = bgale();
  provoliEpifaneion(r, p);
  const g = grammes(r);
  for (const [k, l] of Object.entries(ANAMENOMENA).filter(x => x[0].includes('-'))) assert.deepEqual(g.filter(x => x[0] === k).map(x => x.slice(3, 9)), [l.map(ell)], k);
  assert.deepEqual(g.find(x => x[0] === 'Χ-03').slice(1, 3), ['2ος – 3ος', 'μεζονέτα']);
  assert.ok(g.some(x => x[0] === 'Σύνολο, 1ος όροφος') && g.some(x => x[0] === 'Σύνολο, Ισόγειο') && g.some(x => x[0] === 'Σύνολο κτιρίου Υ'));
  assert.deepEqual(g.at(-1), ['Γενικό σύνολο', '6', '330,00', '65,00', '39,50', '434,50', '100,00']);
  assert.equal(ola(r).filter(x => x.tagName === 'button').length, 6);
});

test('επικεφαλίδες: ποτέ σκέτο «ποσοστό», ούτε «καθαρό» ή «μικτό»· το «*» μόνο με παραδοχές', () => {
  const p = bgale();
  for (const { onoma } of stilesEpifaneion(p)) { assert.doesNotMatch(onoma, /καθαρ|μικτ|χιλιοστ/i); if (/ποσοστό/i.test(onoma)) assert.match(onoma, /^Ποσοστό επιφάνειας στο /); }
  assert.equal(stilesEpifaneion(p).filter(s => s.onoma.endsWith(' *')).length, 5);
  assert.equal(stilesEpifaneion({ ...p, katastasi: 'pliris' }).filter(s => s.onoma.endsWith(' *')).length, 0);
  const r = riza(); kefalidaEpifaneion(r, p, META);
  for (const x of [FRASI_EPIFANEION, 'Πίνακας ποσοστών · ΦΑΝΤΑΣΤΙΚΟ ΠΑΡΑΔΕΙΓΜΑ', KATASTASEIS_EPIFANEION.me_paradoxi.etiketa, '* Παραδοχές (1)', 'abc123']) assert.ok(keimeno(r).includes(x), x);
});

test('ελλιπής: λίστα με ό,τι λείπει και πού διορθώνεται, «—» παντού, κανένα ποσοστό και κανένα μηδενικό', () => {
  const p = ellipis(), k = riza(), r = riza();
  kefalidaEpifaneion(k, p, META); provoliEpifaneion(r, p);
  assert.match(keimeno(k), /Τι λείπει \(1\)[\s\S]*Υ-02[\s\S]*λείπει το εμβαδόν/);
  for (const g of grammes(r).filter(x => /^[ΧΥ]-/.test(x[0]))) assert.deepEqual(g.slice(4, 9), ['—', '—', '—', '—', '—'], g[0]);
  assert.match(vimataEpifaneion(p, p.grammes[0]).at(-1).keimeno, /λείπουν δεδομένα/);
  assert.doesNotMatch(csvEpifaneion(p, META), /26,18|;0,00/);
});

test('«Γιατί;»: οι πράξεις με τη σειρά· τα χιλιοστά φαίνονται μόνο εδώ, με τη διαφορά γραμμένη', () => {
  const p = bgale(), v = vimataEpifaneion(p, p.grammes.find(g => g.kodikos === 'Χ-03')), k = v.map(x => x.keimeno);
  assert.match(k[0], /^2ος 50,00 \+ 3ος 30,00 = 80,00 τ\.μ\./);
  assert.ok(k.includes('50,00 × 20,00 ÷ 50,00 = 20,00 τ.μ.') && k.includes('121,00 ÷ 302,50 = 40,00 %'));
  assert.match(k.join('\n'), /\(80,00 \+ 30,00\) × 27,50 ÷ \(225,00 \+ 50,00\) = 11,00 τ\.μ\., από έναν χώρο που εξυπηρετεί όλο το κτίριο/);
  const x = structuredClone(FANTASTIKA.mazi);
  x.pinakes[0].grammes[0].kodikos = 'Χ-03';
  assert.match(vimataEpifaneion(p, p.grammes.find(g => g.kodikos === 'Χ-03'), x).at(-1).keimeno, /^176 στα 1000\. Είναι άλλος αριθμός/);
  const r = riza(); provoliEpifaneion(r, p, x);
  assert.doesNotMatch(keimeno(r), /Χιλιοστά/);
  const b = ola(r).find(e => e.tagName === 'button');
  b.akroates.click();
  assert.equal(b.attrs['aria-expanded'], 'true');
});

test('λεπτομέρειες: κοινόχρηστα με το μοίρασμά τους, ενημέρωση διπλωμένη, sha256 κάθε πηγής', () => {
  const r = riza(), p = bgale(); leptomereiesEpifaneion(r, p);
  const t = keimeno(r);
  for (const x of ['ΚΛ-1 · ΚΛΙΜΑΚΟΣΤΑΣΙΟ', 'στα ακίνητα του ορόφου', 'σε όλο το κτίριο', 'Για ενημέρωση, δεν μετρούν στο ποσοστό', 'Χ-01', p.piges[0].sha256]) assert.ok(t.includes(x), x);
  assert.equal(ola(r).filter(e => e.tagName === 'details').length, 1);
});

test('CSV: σήμανση πάνω, ελληνικά δεκαδικά, ίδιες στήλες με την οθόνη', () => {
  const p = bgale(), c = csvEpifaneion(p, META).split('\r\n');
  assert.match(c[0], /^\uFEFFΣΧΕΔΙΟ/);
  assert.ok(c.includes(`Χ-02;"=""1ος""";διαμέρισμα;40,00;8,00;4,80;52,80;17,46;12,15;`), c.find(x => x.startsWith('Χ-02')));
  assert.ok(c.some(x => x.startsWith('Γενικό σύνολο;;;330,00;65,00;39,50;434,50;;100,00')));
});

/** Τα κελιά ενός φύλλου: γραμμή → { στήλη: τιμή }. */
function kelia(xml) {
  const l = [], k = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  for (const [, st, n, t] of xml.matchAll(/<c r="([A-Z]+)(\d+)"[^>]*>(.*?)<\/c>/gs)) (l[n - 1] ??= {})[st] = t.startsWith('<v>') ? Number(t.slice(3, -4)) : k(t.replace(/<\/?(?:is|t)(?: [^>]*)?>/g, ''));
  return l;
}

test('xlsx: τρία φύλλα, μόνο τιμές, και ξαναδιαβάζεται με τους ίδιους αριθμούς', async () => {
  const p = bgale({ akinita: [{ kodikos: 'Χ-02', eidos: '=1+1 <b>&' }] }), b = xlsxEpifaneion(p, META), zip = await diavaseZip(b), xml = f => new TextDecoder().decode(zip.get(f));
  const fylla = [...zip.keys()].filter(k => k.includes('/sheet')), stiles = stilesEpifaneion(p);
  assert.deepEqual(fylla, [1, 2, 3].map(n => `xl/worksheets/sheet${n}.xml`));
  for (const f of fylla) assert.doesNotMatch(xml(f), /<f[ >]/, `${f}: κανένας τύπος`);
  const l = kelia(xml(fylla[0]));
  assert.match(l[0].A, /^ΣΧΕΔΙΟ/);
  assert.deepEqual([...'ABCDEFGHIJ'].map(s => l[3][s]), stiles.map(s => s.onoma));
  for (const g of p.grammes) { const x = l.find(y => y.A === g.kodikos); assert.deepEqual([x.D, x.E, x.F, x.G, x.H, x.I], [g.E, g.S, g.M, g.T, g.pososto_ktirioy, g.pososto_synoloy].map(Number), g.kodikos); }
  assert.equal(l.find(x => x.A === 'Χ-02').C, '=1+1 <b>&');
  assert.deepEqual([l.at(-1).A, l.at(-1).G, l.length], ['Γενικό σύνολο', 434.5, 4 + seiresEpifaneion(p).length]);
  assert.equal(kelia(xml(fylla[1])).slice(4).reduce((s, x) => s + x.D, 0), 104.5);
  assert.deepEqual(b, xlsxEpifaneion(p, META));
});

test('ΚΑΜΙΑ ΟΙΚΟΝΟΜΙΚΗ ΛΕΞΗ στον κώδικα της σελίδας, και κανένα import από οικονομικά', () => {
  const ana = f => readFileSync(new URL(`../../public/${f}`, import.meta.url), 'utf8');
  for (const f of ['xiliosta.html', 'xiliosta.css', 'xiliosta.js', 'xiliosta-koina.js', 'xiliosta-fortotis.js', 'pososta.js', 'pososta-koina.js', 'pososta-xlsx.js']) {
    const k = ana(f).split('\n').filter(g => !g.startsWith('const OIKONOMIKA = '));   // η μία γραμμή που δηλώνει τις λέξεις που ψάχνουμε
    assert.deepEqual(k.flatMap((g, n) => oikonomika(g.replace(/\$[{(\/$]/g, ''), {}, `${f}:${n + 1}`)), [], f);
    assert.doesNotMatch(k.join('\n'), /(?:from|import\()\s*'[^']*oikonomik/i, f);
  }
  assert.equal([0, 1, -1, -2].map(onomaOrofoy).join(), 'Ισόγειο,1ος,Υπόγειο,2ο υπόγειο');
});
