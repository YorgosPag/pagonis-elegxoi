// Πίνακας ποσοστών (ADR-0035): ο υπολογισμός, το κλειστό σχήμα και η εντολή που βγάζει τα δεδομένα. Συνθετικά δεδομένα.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { diavasePaketo, elegxoiEpifaneion, lathiSximatosEpifaneion, oikonomika } from '../../public/pososta-koina.js';
import { lathiSximatos } from '../../public/xiliosta-koina.js';
import { diavaseParadoxes, dyoDekadika, klasma, posostaMeYpoloipo, ypologise } from '../pososta_ypologismos.mjs';
import { xoroiIfc } from '../ifc_xoroi.mjs';
import { etoimasePaketo } from '../pososta.mjs';
import { AKINITA, ANAMENOMENA, PARADOXES, XOROI, eisodos, grapsePlires, ifcXY, xiliostaXY } from './pososta_fantastika.mjs';
import { FANTASTIKA } from './xiliosta_fantastika.mjs';

const par = (alla = {}) => diavaseParadoxes({ ...structuredClone(PARADOXES), ...alla });
const bgale = (alla = {}, dedomena = {}) => ypologise({ paradoxes: par(alla), ...eisodos(dedomena) });
const seira = x => ['E', 'S', 'M', 'T', 'pososto_ktirioy', 'pososto_synoloy'].map(k => x[k]);
const paketo = (p, xiliosta = null) => JSON.stringify({ ekdosi_sxhmatos: 2, xiliosta, pinakas_epifaneion: p });
const grammi = (p, k) => p.grammes.find(g => g.kodikos === k);
const allaxe = (p, f) => { const q = structuredClone(p); f(q); return q; };

test('το παράδειγμα με το χέρι: κάθε γραμμή, κάθε κτίριο και το σύνολο', () => {
  const p = bgale();
  for (const g of p.grammes) assert.deepEqual(seira(g), ANAMENOMENA[g.kodikos], g.kodikos);
  for (const k of p.ktiria) assert.deepEqual(seira(k), ANAMENOMENA[k.ktirio], k.ktirio);
  assert.deepEqual(seira(p.geniko), ANAMENOMENA.geniko);
  assert.deepEqual(p.grammes.map(g => g.kodikos), ['Χ-04', 'Χ-01', 'Χ-02', 'Χ-03', 'Υ-01', 'Υ-02'], 'από κάτω προς τα πάνω, ανά κτίριο');
  assert.deepEqual(grammi(p, 'Χ-03').epipeda, [{ orofos: 2, E: '50.00', S: '20.00' }, { orofos: 3, E: '30.00', S: '10.00' }]);
  assert.deepEqual(p.leipei, []);
  assert.equal(p.katastasi, 'me_paradoxi', 'τα κοινόχρηστα είναι χωρίς τοίχους: δηλωμένη παραδοχή');
  assert.deepEqual(lathiSximatosEpifaneion(p), []);
  assert.deepEqual(elegxoiEpifaneion(p).filter(e => e.ok === false), []);
  assert.equal(diavasePaketo(paketo(p)).epifaneies.grammes.length, 6);
});

test('αποθήκη και αυλός δεν μοιράζονται, και η αποθήκη δεν μπαίνει στο ποσοστό', () => {
  const p = bgale();
  assert.equal(p.koinochrista.length, 6);
  assert.deepEqual(grammi(p, 'Χ-01').enimerosi, { katharo_m2: '53.00', hmiypaithrioi_m2: '10.00', exostes_m2: '20.00', apothikes: [{ kodikos: 'ΑΠ-1', m2: '6.40' }], theseis: ['Θ-1'] });
});

test('αποθήκη που την έχει μόνο το μοντέλο φαίνεται στην ενημέρωση· δωμάτιο που λέγεται αποθήκη όχι, και το ποσοστό δεν αλλάζει', () => {
  const xoroi = [...XOROI, ['0ROOM_X00000000000010', 'Χ', 'Χ-01-02', 'ΑΠΟΘΗΚΗ', 1, 2, 'ΔΩΜΑΤΙΑ Χ-01'], ['0APOTH_X00000000000011', 'Χ', 'Χ-02 ΑΠ-1', 'ΑΠΟΘΗΚΗ', -1, null]];
  const p = bgale({}, { xoroi, xiliosta: { ...xiliostaXY(AKINITA, xoroi), apothikes: [] } });
  assert.deepEqual(['Χ-01', 'Χ-02', 'Χ-03'].map(k => grammi(p, k).enimerosi.apothikes), [[{ kodikos: 'Χ-01 ΑΠ-1', m2: '6.40' }], [{ kodikos: 'Χ-02 ΑΠ-1', m2: null }], []]);
  assert.equal(grammi(p, 'Χ-01').enimerosi.katharo_m2, '55.00');
  for (const g of p.grammes) assert.deepEqual(seira(g), ANAMENOMENA[g.kodikos], g.kodikos);
  assert.ok(diavasePaketo(paketo(p)));
});

test('μικρό κτίριο με πολλούς κοινόχρηστους: ο έλεγχος δεν απορρίπτει σωστό πίνακα από τη στρογγύλευση', () => {
  const d = eisodos({ akinita: [['Χ-01', 'Χ', [[1, 80]], 70], ['Υ-01', 'Υ', [[1, 90]], 80]], xoroi: Array.from({ length: 30 }, (_, n) => [`0KOINO_X${String(n).padStart(14, '0')}`, 'Χ', `Κ-${n}`, 'ΕΙΣΟΔΟΣ', 0, 10.004]) });
  for (const m of d.montela.values()) m.xoroi = m.xoroi.filter(x => x.perigrafi === 'ΕΙΣΟΔΟΣ');
  const p = ypologise({ paradoxes: par(), ...d });
  assert.equal(grammi(p, 'Χ-01').M, '300.12', '30 × 10,004, ενώ τα 30 στρογγυλεμένα δίνουν 300,00');
  assert.ok(diavasePaketo(paketo(p)));
  assert.throws(() => diavasePaketo(paketo(allaxe(p, q => { q.grammes[0].M = '300.40'; q.grammes[0].T = '380.40'; q.ktiria[0].M = '300.40'; q.ktiria[0].T = '380.40'; }))), /Χ/);
});

test('ποσοστά με μεγαλύτερο υπόλοιπο: πάντα 100,00, και η ισοβαθμία λύνεται αλφαβητικά', () => {
  assert.deepEqual([...posostaMeYpoloipo([['γ', klasma(1)], ['α', klasma(1)], ['β', klasma(1)]])], [['γ', 3333n], ['α', 3334n], ['β', 3333n]]);
  for (let n = 1; n <= 60; n++) {
    const l = Array.from({ length: n }, (_, i) => [`κ${String(i).padStart(2, '0')}`, klasma(((i * 7919 + n * 104729) % 9000 + 1000) / 100)]);
    assert.equal([...posostaMeYpoloipo(l).values()].reduce((s, v) => s + v, 0n), 10000n);
  }
  assert.equal(dyoDekadika(klasma('17.455')), '17.46');
  assert.equal(dyoDekadika(klasma('-0.005')), '-0.01');
});

test('άλλα κοινόχρηστα σε όλο το κτίριο: αλλάζουν τα τ.μ., όχι το ποσοστό στο κτίριο', () => {
  const a = bgale(), b = bgale({}, { xoroi: XOROI.map(x => (x[2] === 'ΕΙΣ' ? [...x.slice(0, 5), x[5] * 3] : x)) });
  assert.notEqual(grammi(a, 'Χ-01').T, grammi(b, 'Χ-01').T);
  for (const g of a.grammes) assert.equal(grammi(b, g.kodikos).pososto_ktirioy, g.pososto_ktirioy, g.kodikos);
});

test('λείπει ένα εμβαδόν: κανένα μερίδιο και κανένα ποσοστό, πουθενά', () => {
  const p = bgale({}, { akinita: AKINITA.map(a => (a[0] === 'Υ-02' ? [a[0], a[1], [[1, null]], a[3]] : a)) });
  assert.equal(p.katastasi, 'ellipis');
  assert.deepEqual(p.leipei.map(l => l.antikeimeno), ['Υ-02']);
  for (const g of p.grammes) assert.deepEqual(seira(g).slice(1), [null, null, null, null, null], g.kodikos);
  assert.equal(grammi(p, 'Χ-01').E, '60.00', 'ό,τι ξέρει το μοντέλο φαίνεται');
  assert.equal(p.geniko.E, null);
  assert.ok(diavasePaketo(paketo(p)));
});

test('χώροι από το κείμενο του IFC: όνομα, ζώνη, όροφος, εμβαδόν, και σφάλμα για άλλη μονάδα', () => {
  const { xoroi } = xoroiIfc(Buffer.from(ifcXY('Χ'))), x = g => xoroi.find(y => y.guid === g);
  assert.deepEqual(x(XOROI[0][0]), { guid: XOROI[0][0], onoma: 'ΚΛ-1', perigrafi: 'ΚΛΙΜΑΚΟΣΤΑΣΙΟ', typos: 'ΔΩΜΑΤΙΟ', zones: [], orofos: '01', emvada: { NetFloorArea: 20, GrossFloorArea: null } });
  assert.deepEqual(xoroi.find(y => y.onoma === 'Χ-01-01').zones, ['ΔΩΜΑΤΙΑ Χ-01']);
  assert.throws(() => xoroiIfc(Buffer.from(ifcXY('Χ').replace('.AREAUNIT.,$', '.AREAUNIT.,.MILLI.'))), /δεν είναι τ\.μ\./);
  assert.throws(() => xoroiIfc(Buffer.from('PK')), /δεν είναι αρχείο IFC/);
});

test('κοινόχρηστο χωρίς εμβαδόν στο μοντέλο: λείπει, δεν μετρά μηδέν', () => {
  const p = bgale({}, { xoroi: XOROI.map(x => (x[0] === XOROI[1][0] ? [...x.slice(0, 5), null] : x)) });
  assert.deepEqual([p.katastasi, p.geniko.T, p.koinochrista.find(k => k.guid === XOROI[1][0]).m2], ['ellipis', null, null]);
  assert.match(p.leipei[0].diorthosi, /NetFloorArea/);
  assert.ok(diavasePaketo(paketo(p)));
});

test('χώρος που δεν τον πιάνει κανένας κανόνας δεν μαντεύεται: λείπει', () => {
  const p = bgale({ xoroi: PARADOXES.xoroi.slice(0, 2) });
  assert.equal(p.katastasi, 'ellipis');
  assert.match(p.leipei[0].antikeimeno, /ΑΥ-1/);
});

test('δεκτή απόκλιση από τους Ελέγχους θέλει λόγο· αλλιώς ο πίνακας είναι ελλιπής', () => {
  const m2 = Object.fromEntries(AKINITA.map(([k, , ep]) => [k, ep.reduce((s, e) => s + e[1], 0)]));
  assert.equal(bgale({ elegxos_emvadon: { pigi: 'π', m2 } }).elegxoi_pigis[0].ok, true);
  const alla = { ...m2, 'Χ-02': 42.5 }, xoris = bgale({ elegxos_emvadon: { pigi: 'π', m2: alla } });
  assert.equal(xoris.katastasi, 'ellipis');
  assert.match(xoris.leipei[0].keimeno, /40,00 τ\.μ\., οι Έλεγχοι 42,50/);
  const me = bgale({ elegxos_emvadon: { pigi: 'π', m2: alla, dektes_diafores: { 'Χ-02': 'μετρήθηκε και ο έρκερ' } } });
  assert.equal(me.katastasi, 'me_paradoxi');
  assert.match(grammi(me, 'Χ-02').simeioseis[0], /έρκερ/);
  assert.ok(diavasePaketo(paketo(me)));
});

test('περίγραμμα ορόφου που δεν κλείνει σταματά τα ποσοστά', () => {
  const p = m2 => bgale({ perigrammata: [{ ktirio: 'Χ', orofos: 1, m2, pigi: 'π' }] });
  assert.equal(p(120).elegxoi_pigis.at(-1).ok, true);
  assert.equal(p(123).katastasi, 'ellipis');
  assert.ok(diavasePaketo(paketo(p(123))));
});

test('εξαιρέσεις: ακίνητο χωρίς μερίδιο ορόφου, και κοινόχρηστο με άλλο μοίρασμα', () => {
  const p = bgale({ akinita: [{ kodikos: 'Χ-02', eidos: 'κατάστημα', xoris_meridio_orofoy: 'δική του είσοδος' }] });
  assert.deepEqual([grammi(p, 'Χ-02').S, grammi(p, 'Χ-01').S, grammi(p, 'Χ-02').eidos], ['0.00', '20.00', 'κατάστημα']);
  assert.ok(diavasePaketo(paketo(p)));
  const q = bgale({ koinochrista: [{ guid: XOROI[0][0], moirasma: 'ktirio', pigi: 'εξυπηρετεί όλους' }] });
  assert.equal(grammi(q, 'Χ-01').S, '0.00');
  assert.equal(q.ktiria[0].M, '47.50');
  assert.ok(diavasePaketo(paketo(q)));
});

test('άλλο μοντέλο στα κοινόχρηστα από ό,τι στα ακίνητα: σφάλμα', () => {
  const e = eisodos();
  e.montela.get('Χ').sha256 = 'f'.repeat(64);
  assert.throws(() => ypologise({ paradoxes: par(), ...e }), /άλλο μοντέλο/);
  assert.throws(() => ypologise({ paradoxes: par(), ...eisodos({ xiliosta: { ...xiliostaXY(), vasi_emvadou: { kodikos: 'katharo', perigrafi: 'κ' } } }) }), /δεν ανακατεύονται/);
});

test('παραδοχές: άγνωστο πεδίο, παράμετρος χωρίς πηγή και άγνωστο ακίνητο δεν περνούν', () => {
  assert.throws(() => par({ timokatalogos: [] }), /άγνωστο πεδίο «timokatalogos»/);
  assert.throws(() => par({ parametroi: { anochi_m2: { timi: 0.1 } } }), /pigi/);
  assert.throws(() => par({ parametroi: { allo: { timi: 1, pigi: 'π' } } }), /άγνωστη παράμετρος/);
  assert.throws(() => bgale({ akinita: [{ kodikos: 'Χ-99' }] }), /Χ-99/);
});

// ---------- κανένα οικονομικό στοιχείο ----------
test('ΚΑΝΕΝΑ ΟΙΚΟΝΟΜΙΚΟ ΠΕΔΙΟ στα δεδομένα της σελίδας, σε κανένα επίπεδο', () => {
  const p = bgale(), x = xiliostaXY();
  const MERI = { ριζα: q => q, γραμμή: q => q.grammes[0], επίπεδο: q => q.grammes[0].epipeda[0], ενημέρωση: q => q.grammes[0].enimerosi, κτίριο: q => q.ktiria[0], σύνολο: q => q.geniko, κοινόχρηστο: q => q.koinochrista[0], παράμετρος: q => q.parametroi[0] };
  assert.ok(diavasePaketo(paketo(p, x)));
  for (const pedio of ['timi_polisis', 'kostos', 'kerdos', 'esoda', 'axia', 'price', 'cost', 'profit', 'posotita_x']) {
    for (const [meros, f] of Object.entries(MERI)) assert.throws(() => diavasePaketo(paketo(allaxe(p, q => { f(q)[pedio] = 1000; }), x)), new RegExp(pedio), `${pedio}, ${meros}`);
    for (const f of [q => q, q => q.katoikies[0], q => q.katoikies[0].epipeda[0], q => q.apothikes[0]]) assert.throws(() => diavasePaketo(paketo(p, allaxe(x, q => { f(q)[pedio] = 1000; }))), new RegExp(pedio), `${pedio}, χιλιοστά`);
    assert.throws(() => diavasePaketo(JSON.stringify({ ...JSON.parse(paketo(p, x)), [pedio]: 1 })), new RegExp(pedio), `${pedio}, πακέτο`);
    assert.throws(() => diavasePaketo(JSON.stringify({ ...x, [pedio]: 1 })), new RegExp(pedio), `${pedio}, σχήμα 1`);
  }
});

test('ούτε οικονομικό κείμενο: σημείωση, παραδοχή ή πηγή με ποσό', () => {
  const p = bgale();
  for (const k of ['πωλείται 1.000 €', 'κόστος κατασκευής', 'με Κέρδος', 'ΕΣΟΔΑ', '250000 ευρώ', 'τιμή πώλησης', '1500 EUR', 'αξία ακινήτου']) {
    for (const f of [q => q.grammes[0].simeioseis, q => q.paradoxes]) assert.throws(() => diavasePaketo(paketo(allaxe(p, q => f(q).push(k)))), /«/, k);
  }
  for (const k of ['αξιοποίηση δώματος', 'δοκιμή', 'ευρωπαϊκό πρότυπο', 'τιμή παραμέτρου', XOROI[0][0]]) assert.deepEqual(oikonomika(k), [], k);
});

// ---------- σχήμα ----------
test('το σχήμα 1 ανοίγει όπως πριν, και άγνωστο πεδίο του είναι πια σφάλμα', () => {
  for (const [k, r] of Object.entries(FANTASTIKA)) {
    const d = diavasePaketo(JSON.stringify(r));
    assert.deepEqual(d, { xiliosta: r, epifaneies: null }, k);
    assert.deepEqual(lathiSximatos({ ...r, allo: 1 }), ['αποτέλεσμα: άγνωστο πεδίο: allo']);
  }
});

test('αλλοιωμένος πίνακας δεν περνά', () => {
  const p = bgale(), D = {
    'ποσοστό +0,01': q => { q.grammes[0].pososto_ktirioy = '16.37'; }, 'ανταλλαγή ποσοστών': q => { [q.grammes[1].pososto_ktirioy, q.grammes[2].pososto_ktirioy] = [q.grammes[2].pososto_ktirioy, q.grammes[1].pososto_ktirioy]; },
    'κοινόχρηστο που χάθηκε': q => { q.koinochrista.pop(); }, 'διπλό ακίνητο': q => { q.grammes[1].kodikos = q.grammes[0].kodikos; }, 'πλήρης με παραδοχές': q => { q.katastasi = 'pliris'; },
    'ελλιπής με ποσοστά': q => { q.katastasi = 'ellipis'; q.leipei.push({ antikeimeno: 'Χ-01', keimeno: 'λ', diorthosi: '' }); }, 'E γραμμής': q => { q.grammes[0].E = '46.00'; }, 'σύνολο T': q => { q.geniko.T = '435.50'; },
    'αριθμός αντί για κείμενο': q => { q.geniko.T = 434.5; }, 'άλλη μέθοδος': q => { q.methodos.id = 'xiliosta'; }, 'έλεγχος που δεν κλείνει': q => { q.elegxoi_pigis[0].ok = false; },
  };
  for (const [k, f] of Object.entries(D)) assert.throws(() => diavasePaketo(paketo(allaxe(p, f))), Error, k);
});

// ---------- η εντολή ----------
test('από αρχεία σε πακέτο: ίδιο αποτέλεσμα, με το αποτύπωμα κάθε πηγής, και ποτέ κάτω από public', t => {
  const f = mkdtempSync(join(tmpdir(), 'pososta-'));
  t.after(() => rmSync(f, { recursive: true, force: true }));
  const d = grapsePlires(f), { pinakas, keimeno } = etoimasePaketo(d);
  assert.deepEqual(seira(pinakas.geniko), ANAMENOMENA.geniko);
  assert.equal(pinakas.piges.length, 4);
  assert.deepEqual(diavasePaketo(keimeno).epifaneies, pinakas);
  const cli = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL('../pososta.mjs', import.meta.url)), ...a], { encoding: 'utf8' });
  const exo = join(f, 'pososta.json'), ok = cli(d, exo);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /6 ακίνητα, 6 κοινόχρηστοι χώροι/);
  assert.equal(readFileSync(exo, 'utf8'), keimeno);
  assert.notEqual(cli(d, exo).status, 0, 'δεν γράφει πάνω σε υπάρχον');
  mkdirSync(join(f, 'public'));
  const dim = join(f, 'public', 'x.json');
  assert.notEqual(cli(d, dim).status, 0);
  assert.equal(existsSync(dim), false);
});
