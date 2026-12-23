// ΠΛΟΗΓ-ΑΚΙΝ-01 (#560): η λίστα ακινήτων του επιλογέα, μόνο από το GLB χώρων του IFC (Κ-099).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import {
  akinitaApoXorous, anazitisi, diefthynsiAkinitou, einaiXorosAkinitou, entoliPliktrou, etiketaOrofou, fortoseAkinita,
  geitonas, idioKtirio, kanonikopoiisi, ktirioXorou, kwdApoDiefthynsi, omadopoiisi,
} from '../../public/v3/lista_akiniton.js';

function glb(features) {
  let j = Buffer.from(JSON.stringify({ asset: { version: '2.0' }, meshes: [{ extras: { features } }] }), 'utf8');
  if (j.length % 4) j = Buffer.concat([j, Buffer.alloc(4 - (j.length % 4), 0x20)]);
  const h = Buffer.alloc(20);
  h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + j.length, 8);
  h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4E4F534A, 16);
  return Buffer.concat([h, j]);
}
const sha = b => createHash('sha256').update(b).digest('hex');

const XOROI = [
  { kod: 'A-DI-2.03', n: 'Διαμέρισμα Α2.3', ifc: 'IfcSpace.INTERNAL', f: '2', zoni: 'A-DI-2.03' },
  { kod: 'A-DI-2.03-01', n: 'Σαλόνι', ifc: 'IfcSpace.INTERNAL', f: '2', zoni: 'A-DI-2.03' },      // δωμάτιο: όχι
  { kod: 'A-DI-2.01 ΗΜ-1', ifc: 'IfcSpace.USERDEFINED', f: '2', zoni: 'A-DI-2.01' },             // ημιυπαίθριος: όχι
  { kod: 'A-DI-2.01', n: 'Διαμέρισμα Α2.1', ifc: 'IfcSpace.INTERNAL', f: '2', zoni: 'A-DI-2.01' },
  { kod: 'A-DI-10.01', n: 'Μεζονέτα', ifc: 'IfcSpace.INTERNAL', f: '3', zoni: 'A-DI-10.01' },
  { kod: 'A-DI-10.01', n: 'Μεζονέτα', ifc: 'IfcSpace.INTERNAL', f: '2', zoni: 'A-DI-10.01' },
  { kod: 'A-DI-1.01', n: 'Διαμέρισμα Α1.1', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: 'A-DI-1.01' },
  { kod: 'B-KA-0.01', n: 'Κατάστημα', ifc: 'IfcSpace.INTERNAL', f: '0', zoni: 'B-KA-0.01' },
  { kod: 'A-DI-9.01', n: 'Εκτός ευρετηρίου', ifc: 'IfcSpace.INTERNAL', f: '9', zoni: 'A-DI-9.01' },
  { kod: 'A-TO-1', n: 'Τοίχος', ifc: 'IfcWall', f: '1', zoni: 'A-TO-1' },                       // όχι χώρος
  { kod: 'A-DI-1.02', n: 'Χωρίς όροφο', ifc: 'IfcSpace.INTERNAL', f: null, zoni: 'A-DI-1.02' },
];
const EURETIRIO = { orofoi: [{ id: '0', onoma: 'Ισόγειο' }, { id: '1' }, { id: '2', n: 'Β όροφος' }, { id: '3' }] };

test('ακίνητο = IfcSpace με κωδικό ίσο με τη ζώνη του· δωμάτια, ημιυπαίθριοι και άλλα στοιχεία έξω', () => {
  assert.equal(einaiXorosAkinitou(XOROI[0]), true);
  assert.equal(einaiXorosAkinitou(XOROI[1]), false);
  assert.equal(einaiXorosAkinitou(XOROI[2]), false);
  assert.equal(einaiXorosAkinitou(XOROI[9]), false);
  assert.equal(einaiXorosAkinitou({ ifc: 'IfcSpace', kod: '', zoni: '' }), false);
});

test('κτίριο: πεδίο ktirio, αλλιώς το πρώτο τμήμα του κωδικού· ετικέτα ορόφου από το ευρετήριο', () => {
  assert.equal(ktirioXorou({ kod: 'A-DI-1.01' }), 'A');
  assert.equal(ktirioXorou({ kod: 'X', ktirio: 'Β' }), 'Β');
  assert.equal(ktirioXorou({ kod: 'XYZ' }), '');
  assert.equal(etiketaOrofou({ id: '0', onoma: 'Ισόγειο' }), 'Ισόγειο');
  assert.equal(etiketaOrofou(null, '4'), 'Όροφος 4');
});

test('η λίστα: ταξινόμηση κτίριο → όροφος του ευρετηρίου → κωδικός αριθμητικά, μεζονέτα μία φορά', () => {
  const l = akinitaApoXorous(XOROI, EURETIRIO);
  assert.deepEqual(l.map(a => a.kwd), ['A-DI-1.01', 'A-DI-2.01', 'A-DI-2.03', 'A-DI-10.01', 'B-KA-0.01']);
  const m = l.find(a => a.kwd === 'A-DI-10.01');
  assert.deepEqual(m.orofoi, ['2', '3']);
  assert.equal(m.orofos, '2');
  assert.equal(m.etiketaOrofou, 'Β όροφος');
  assert.equal(l[0].etiketaOrofou, 'Όροφος 1');
  // Χωρίς ευρετήριο: και ο όροφος 9.
  assert.ok(akinitaApoXorous(XOROI).some(a => a.kwd === 'A-DI-9.01'));
  assert.deepEqual(akinitaApoXorous(null), []);
});

test('ομαδοποίηση ανά κτίριο και όροφο', () => {
  const g = omadopoiisi(akinitaApoXorous(XOROI, EURETIRIO));
  assert.deepEqual(g.map(k => k.ktirio), ['A', 'B']);
  assert.deepEqual(g[0].orofoi.map(o => [o.orofos, o.etiketa, o.akinita.length]), [['1', 'Όροφος 1', 1], ['2', 'Β όροφος', 3]]);
  assert.equal(g[1].orofoi[0].etiketa, 'Ισόγειο');
});

test('αναζήτηση χωρίς τόνους, με ελληνικά ή λατινικά γράμματα, όλες οι λέξεις', () => {
  const l = akinitaApoXorous(XOROI, EURETIRIO);
  assert.equal(kanonikopoiisi('  Διαμέρισμα   Α2 '), kanonikopoiisi('διαμερισμα a2'));
  assert.deepEqual(anazitisi(l, 'α2.3').map(a => a.kwd), ['A-DI-2.03']);       // «α» ελληνικό = «a» λατινικό
  assert.deepEqual(anazitisi(l, 'καταστημα').map(a => a.kwd), ['B-KA-0.01']);
  assert.deepEqual(anazitisi(l, 'ισογειο').map(a => a.kwd), ['B-KA-0.01']);
  assert.deepEqual(anazitisi(l, 'διαμερισμα 2.01').map(a => a.kwd), ['A-DI-2.01']);
  assert.equal(anazitisi(l, '').length, l.length);
  assert.deepEqual(anazitisi(l, 'ζζζ'), []);
  assert.equal(idioKtirio('Α', 'A'), true);
  assert.equal(idioKtirio('Β', 'A'), false);
});

test('προηγούμενο / επόμενο: null στα άκρα και για άγνωστο κωδικό', () => {
  const l = akinitaApoXorous(XOROI, EURETIRIO);
  assert.equal(geitonas(l, 'A-DI-2.01', 1), 'A-DI-2.03');
  assert.equal(geitonas(l, 'A-DI-2.01', -1), 'A-DI-1.01');
  assert.equal(geitonas(l, 'A-DI-1.01', -1), null);
  assert.equal(geitonas(l, 'B-KA-0.01', 1), null);
  assert.equal(geitonas(l, 'ΑΓΝΩΣΤΟ', 1), null);
});

test('διεύθυνση: αλλάζει μόνο το ?akinito=', () => {
  const h = 'https://x.web.app/meleti.html?ergo=pagonis&akinito=A-DI-1.01#k';
  assert.equal(kwdApoDiefthynsi(h), 'A-DI-1.01');
  const n = new URL(diefthynsiAkinitou(h, 'A-DI-2.03'));
  assert.equal(n.searchParams.get('ergo'), 'pagonis');
  assert.equal(n.searchParams.get('akinito'), 'A-DI-2.03');
  assert.equal(n.hash, '#k');
  assert.equal(kwdApoDiefthynsi('https://x/meleti.html'), '');
});

test('πλήκτρα: Alt+PageUp / Alt+PageDown, ποτέ με Ctrl, ⌘, Shift ή κρατημένο', () => {
  assert.equal(entoliPliktrou({ altKey: true, key: 'PageUp' }), -1);
  assert.equal(entoliPliktrou({ altKey: true, key: 'PageDown' }), 1);
  assert.equal(entoliPliktrou({ altKey: true, key: 'ArrowLeft' }), null);   // το Πίσω του browser
  assert.equal(entoliPliktrou({ key: 'PageDown' }), null);
  assert.equal(entoliPliktrou({ altKey: true, ctrlKey: true, key: 'PageDown' }), null);
  assert.equal(entoliPliktrou({ altKey: true, shiftKey: true, key: 'PageDown' }), null);
  assert.equal(entoliPliktrou({ altKey: true, repeat: true, key: 'PageDown' }), null);
});

test('φόρτωση από τις πηγές του μοντέλου, με έλεγχο sha256 (κλειστό)', async () => {
  const b = glb(XOROI);
  const zitithike = [];
  const piges = s => ({
    index: async () => ({ ...EURETIRIO, xoroi: { sha256: s } }),
    pigi: async id => { zitithike.push(id); return { sha: sha(b), b64: b.toString('base64') }; },
  });
  const l = await fortoseAkinita(piges(sha(b)));
  assert.equal(l.length, 5);
  assert.deepEqual(zitithike, ['xoroi']);
  await assert.rejects(fortoseAkinita(piges('0'.repeat(64))), /sha256/);
  await assert.rejects(fortoseAkinita({ index: async () => ({}), pigi: async () => null }), /χώρους/);
  await assert.rejects(fortoseAkinita(null), /πηγές/);
});
