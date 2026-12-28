// Οι προμετρήσεις σε .xlsx (ADR-0041): ένα φύλλο ανά συνεργείο, οι ίδιοι αριθμοί, κενές στήλες προμηθευτή, κανένας τύπος.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fyllaPrometriseon, STILES_PROMITHEFTI, xlsxPrometriseon } from '../../public/prometriseis-xlsx.js';
import { diavaseZip } from '../../public/v3/bcf_eisagogi.js';
import { onomaFyllou } from '../../public/xlsx.js';
import { fantastiko } from './prometriseis_fantastika.mjs';

const META = { ekdosi: 'abc', anevike: '1/2/2030' }, ONOMATA = { ktirio: g => g.ktirio, orofos: g => g.orofos ?? 'Όλο το κτίριο' };
const olo = r => r.grammes.filter(g => g.orofos === null);

test('ένα φύλλο ανά συνεργείο που έχει γραμμές, και τα στοιχεία τελευταία', () => {
  const r = fantastiko();
  assert.deepEqual(fyllaPrometriseon(r, olo(r), ONOMATA, META).map(f => [f.onoma, f.grammes.length]).slice(0, 2), [['Μπετά', 4 + 3], ['Πλακάς', 4 + 2]]);
  assert.deepEqual(fyllaPrometriseon(r, r.grammes.filter(g => g.orofos === '01'), ONOMATA, META).map(f => f.onoma), ['Μπετά', 'Στοιχεία']);
});

test('αριθμοί ως αριθμοί, «λείπει» ως λέξη με τον λόγο, στήλες προμηθευτή κενές', () => {
  const r = fantastiko(), [mpeta, plakas] = fyllaPrometriseon(r, olo(r), ONOMATA, META);
  assert.match(mpeta.grammes[0][0].t, /^Προμελέτη\. Να μη δοθεί παραγγελία/);
  assert.deepEqual(mpeta.grammes[3].slice(-3).map(x => x.t), STILES_PROMITHEFTI);
  assert.deepEqual([mpeta.grammes[4][4], mpeta.grammes[4][6]], [{ a: '1234.56' }, { a: '1321' }]);
  const kolla = plakas.grammes.find(g => g[1]?.t === 'Κόλλα');
  assert.deepEqual([kolla[4].t, kolla[6]], ['λείπει', null]);
  assert.match(kolla[10].t, /Δεν έχει επιλεγεί προϊόν Το δίνει: /);
  for (const f of [mpeta, plakas]) for (const g of f.grammes.slice(4)) assert.equal(g.length, mpeta.grammes[3].length - STILES_PROMITHEFTI.length);
});

test('ονόματα φύλλων: ως 31 χαρακτήρες, χωρίς απαγορευμένα, ποτέ δύο ίδια', () => {
  assert.equal(onomaFyllou('Νερό/Αποχέτευση: [α]'), 'Νερό Αποχέτευση   α');
  const r = fantastiko(), makry = 'Συνεργείο με πολύ μακρύ όνομα που δεν χωρά';
  r.synergeia[0].onoma = `${makry} Α`; r.synergeia[1].onoma = `${makry} Β`;
  const l = fyllaPrometriseon(r, olo(r), ONOMATA, META).map(f => f.onoma);
  assert.equal(new Set(l.map(x => x.toLowerCase())).size, 3);
  assert.ok(l.every(x => x.length <= 31), l.join());
});

test('το αρχείο: ίδια δεδομένα → ίδια bytes, κανένας τύπος, κείμενο με «=» μένει κείμενο', async () => {
  const r = fantastiko(); r.grammes[0].onoma = '=1+1 <b>&';
  const b = xlsxPrometriseon(r, olo(r), ONOMATA, META), zip = await diavaseZip(b), xml = f => new TextDecoder().decode(zip.get(f));
  const fylla = [...zip.keys()].filter(k => k.includes('/sheet'));
  assert.equal(fylla.length, 3);
  for (const f of fylla) assert.doesNotMatch(xml(f), /<f[ >]/, f);
  assert.match(xml(fylla[0]), /=1\+1 &lt;b&gt;&amp;/);
  assert.deepEqual(b, xlsxPrometriseon(r, olo(r), ONOMATA, META));
});
