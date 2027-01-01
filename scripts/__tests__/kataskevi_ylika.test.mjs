// 3D-ΚΑΤ-05 (ADR-0038): η λογική του πίνακα «Υλικά» και το ανέβασμά του. Η σελίδα σε Chromium: selida_kataskevi.test.mjs.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { athroise } from '../../public/kataskevi-ylika-athroisma.js';
import { LEIPEI, allaksanMontela, anaOrofo, diavase, giati, ktiriaYlikon, miasEkdoxis, omades, orofoiYlikon, paraggelia, paraggeliaPollon, posotita } from '../../public/kataskevi-ylika.js';
import { elegxeOrio, etoimase } from '../montela_etoimasia.mjs';
import { arxeiaYlikon, etoimaseYlika } from '../ylika_etoimasia.mjs';
import { GRAMMES, GRAMMES_PANO, arxeiaYlikonDokimis, sha } from './ylika_fantastika.mjs';

const index = JSON.parse(arxeiaYlikonDokimis()['ylika_index.json']), [touvlo, kolla, mpeto] = GRAMMES;
const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true }); });
function fakelos(arxeia) {
  const f = mkdtempSync(join(tmpdir(), 'ylika-'));
  fakeloi.push(f);
  const ola = { 'montelo_3d_0.glb': 'g', 'montelo_3d_index.json': JSON.stringify({ orofoi: [{ id: '0', sha256: sha('g') }] }), ...arxeia };
  for (const [a, k] of Object.entries(ola)) writeFileSync(join(f, a), k);
  return f;
}

test('ό,τι λείπει γράφεται «λείπει» με τον λόγο, ποτέ 0· παραγγελία στη μονάδα που πουλιέται', () => {
  assert.deepEqual(GRAMMES.slice(0, 3).map(posotita), ['1.467 τεμ.', LEIPEI, '0,71 m³']);
  assert.equal(posotita({ ...kolla, kathari: 0 }), LEIPEI);
  assert.equal(paraggelia(touvlo), '1.541 τεμ., σε παλέτες, με φύρα 5%');
  assert.deepEqual([paraggelia(kolla), paraggelia({ paraggelia: { posotita: null, monada: 'τεμ.' } })], ['', LEIPEI]);
  assert.deepEqual([touvlo, kolla, mpeto].map(giati), ['', 'Δεν γράφει κατανάλωση. Το δίνει: το τεχνικό φύλλο.', 'Ενδεικτικό. Παραδοχή χωρίς πηγή.']);
});

test('κτίρια και όροφοι που έχουν υλικά, συνεργεία και εργασίες με τη σειρά του ευρετηρίου', () => {
  assert.deepEqual(ktiriaYlikon(index).map(k => k.id), ['T2']);
  const x = { ...index, arxeia: ['SYN', '01', '00'].map(orofos => ({ ktirio: 'T2', orofos, arxeio: `ylika_T2_${orofos}.json`, sha256: '' })) };
  assert.deepEqual(orofoiYlikon(x, 'T2').map(o => o.id), ['00', '01', 'SYN']);
  const o = omades(index, [...GRAMMES, { ...touvlo, synergeio: 'neo', ergasia: 'kati' }]);
  assert.deepEqual(o.map(s => [s.onoma, s.ergasies.map(e => [e.onoma, e.grammes.length])]), [['Καλουπατζής', [['Κολόνες', 3]]], ['Χτίστης', [['Τοίχοι', 2], ['Σενάζ', 1]]], ['neo', [['kati', 1]]]]);
});

test('στήριξη: μία εκδοχή κάθε φορά, οι γραμμές χωρίς εκδοχή πάντα', () => {
  const ylika = z => { const { ekdoxi, grammes } = miasEkdoxis(GRAMMES.slice(3), z); return [ekdoxi, grammes.map(g => g.yliko)]; };
  assert.deepEqual(ylika('metallika'), ['metallika', ['panel', 'pontidi']]);
  assert.deepEqual(ylika('alli'), ['lataki', ['panel', 'lataki']]);
  assert.deepEqual(miasEkdoxis([touvlo], 'lataki'), { ekdoxi: null, grammes: [touvlo] });
});

test('πολλοί όροφοι: μία γραμμή ανά υλικό· όπου λείπει όροφος, κανένα σύνολο σαν πλήρες', () => {
  const l = athroise([{ onoma: 'Ισόγειο', grammes: GRAMMES }, { onoma: '1ος', grammes: GRAMMES_PANO }]), tou = y => l.find(g => g.yliko === y);
  assert.deepEqual(l.map(g => g.yliko), GRAMMES.map(g => g.yliko), 'μία γραμμή το καθένα, και τα υλικά ενός μόνο ορόφου');
  const [t, k, m, p] = ['touvlo', 'kolla', 'mpeto', 'panel'].map(tou);
  assert.deepEqual([posotita(t), giati(t), t.merika], ['2.000 τεμ.', '', null]);
  assert.deepEqual(paraggeliaPollon(t), ['2.101 τεμ., σε παλέτες, με φύρα 5%', '']);
  assert.deepEqual(anaOrofo(t), ['Ισόγειο: 1.467 τεμ., παραγγελία 1.541 τεμ., σε παλέτες, με φύρα 5%.', '1ος: 533 τεμ., παραγγελία 560 τεμ., σε παλέτες, με φύρα 5%.']);
  assert.deepEqual([posotita(k), k.merika, giati(k)], [LEIPEI, { kathari: 40, orofoi: ['1ος'] }, 'Λείπει: Ισόγειο. Ισόγειο: Δεν γράφει κατανάλωση. Το δίνει: το τεχνικό φύλλο.']);
  assert.deepEqual(paraggeliaPollon(k), [LEIPEI, 'Λείπει: Ισόγειο. Οι υπόλοιποι: 2 σακιά, 25 kg.']);
  assert.deepEqual([posotita(m), m.merika, m.monada], [LEIPEI, { kathari: 0.714, orofoi: ['Ισόγειο'] }, 'm³'], 'και όταν η γραμμή που λείπει δεν γράφει μονάδα');
  assert.match(giati(m), /^Λείπει: 1ος\./);
  assert.deepEqual([posotita(p), p.orofos, p.stoixeia], ['12,5 m²', '00', GRAMMES[3].stoixeia]);
  assert.deepEqual([posotita(tou('pontidi')), tou('pontidi').ana.length], ['10 τεμ.', 1]);
});

test('πολλοί όροφοι: άλλη συσκευασία δεν προστίθεται, άλλη μονάδα δεν αθροίζεται, ενδεικτικός όροφος κάνει ενδεικτικό το σύνολο', () => {
  const xyla = (posotita, m) => ({ ...touvlo, paraggelia: { posotita, monada: 'ξύλα', syskevasia: `ξύλα ${m} m`, fyra_pct: 0 } }), mia = (...g) => athroise(g.map((x, i) => ({ onoma: `${i + 1}ος`, grammes: [x] })))[0];
  assert.deepEqual(paraggeliaPollon(mia(xyla(5, 5), xyla(7, 6), xyla(1, 5))), ['6 ξύλα, ξύλα 5 m + 7 ξύλα, ξύλα 6 m', '']);
  assert.deepEqual(paraggeliaPollon(mia(mpeto, mpeto)), ['', '']);
  const alli = mia(touvlo, { ...touvlo, monada: 'm²' });
  assert.deepEqual([posotita(alli), alli.merika], [LEIPEI, null]);
  assert.match(giati(alli), /δεν αθροίζεται/);
  const e = mia(touvlo, { ...touvlo, katastasi: 'endeiktiki', logos: 'Παραδοχή.' });
  assert.deepEqual([posotita(e), giati(e)], ['2.934 τεμ.', 'Ενδεικτικό. 2ος: Παραδοχή.']);
  assert.equal(giati(mia(mpeto, mpeto)), 'Ενδεικτικό. Παραδοχή χωρίς πηγή.', 'κοινός λόγος μία φορά');
  assert.equal(posotita(mia({ ...mpeto, kathari: 0.1 }, { ...mpeto, kathari: 0.2 })), '0,3 m³');
});

test('υλικά άλλης έκδοσης του μοντέλου ή αρχείο που άλλαξε: το λέει', async () => {
  const idx = x => ({ pigi: { ktiria: [{ ktirio: 'T2', arxeio: 'T2.ifc', sha256: x.repeat(64) }] } });
  assert.deepEqual([allaksanMontela(index, idx('a')), allaksanMontela(index, idx('b')), allaksanMontela(index, {})], [[], ['T2.ifc'], []]);
  const json = arxeiaYlikonDokimis()['ylika_T2_00.json'], pigi = async () => ({ sha: sha(json), json });
  assert.equal((await diavase(pigi, 'ylika_T2_00', sha(json))).grammes.length, GRAMMES.length);
  await assert.rejects(diavase(pigi, 'ylika_T2_00', sha('x')), /άλλαξαν/);
  await assert.rejects(diavase(async () => ({ sha: sha(json), json: `${json} ` }), 'ylika_T2_00', sha(json)), /άλλαξαν/);
});

test('ανέβασμα: στην ίδια εγγραφή με το μοντέλο· χωρίς υλικά τίποτα δεν αλλάζει', () => {
  const xoris = fakelos({});
  assert.deepEqual([etoimaseYlika(xoris, elegxeOrio), arxeiaYlikon(xoris)], [{ ylika: null, minymata: [] }, []]);
  assert.deepEqual(Object.keys(etoimase(xoris).dedomena).sort(), ['0', 'index']);
  const f = fakelos(arxeiaYlikonDokimis()), { ylika, minymata } = etoimaseYlika(f, elegxeOrio), { dedomena } = etoimase(f, { ylika });
  assert.deepEqual(minymata, []);
  assert.deepEqual(arxeiaYlikon(f), ['ylika_index.json', 'ylika_T2_00.json']);
  assert.deepEqual(Object.keys(dedomena).sort(), ['0', 'index', 'ylika_T2_00', 'ylika_index']);
  assert.deepEqual(JSON.parse(dedomena.index).ylika, { sha256: JSON.parse(dedomena.ylika_index).sha, arxeia: 1 });
});

test('λάθος στα υλικά: μένουν όλα έξω με μήνυμα, και το μοντέλο ανεβαίνει', () => {
  const minima = arxeia => { const r = etoimaseYlika(fakelos(arxeia), elegxeOrio); assert.equal(r.ylika, null); return r.minymata.join(); };
  assert.match(minima(arxeiaYlikonDokimis([{ ...kolla, kathari: 0 }])), /null και μόνο null/);
  assert.match(minima(arxeiaYlikonDokimis([{ ...touvlo, kathari: null }])), /null και μόνο null/);
  assert.match(minima(arxeiaYlikonDokimis([{ ...mpeto, logos: '' }])), /λείπει ο λόγος/);
  assert.match(minima({ ...arxeiaYlikonDokimis(), 'ylika_T2_00.json': '{}' }), /άλλο sha256/);
  assert.match(minima({ 'ylika_index.json': '{' }), /χωρίς αυτά/);
  assert.match(minima(arxeiaYlikonDokimis(GRAMMES, { sxima: 'alli/2' })), /άγνωστη μορφή/);
  assert.match(minima(arxeiaYlikonDokimis(GRAMMES, { arxeia: [{ ktirio: 'T2', orofos: '00', arxeio: '../x.json', sha256: '' }] })), /μη έγκυρο/);
  assert.throws(() => etoimase(fakelos({ 'montelo_3d_ylika_index.glb': 'g', 'montelo_3d_index.json': JSON.stringify({ orofoi: [{ id: 'ylika_index', sha256: sha('g') }] }) })), /ylika_index/);
});
