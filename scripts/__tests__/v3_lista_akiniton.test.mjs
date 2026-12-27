// ΠΛΟΗΓ-ΑΚΙΝ-01: η λίστα ακινήτων του επιλογέα, μόνο από το GLB χώρων του IFC (Κ-099).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import {
  akinitaApoXorous, xorosZonisAkinitou, anazitisi, diefthynsiAkinitou, einaiXorosAkinitou, entoliPliktrou, etiketaOrofou, fortoseAkinita,
  geitonas, idioKtirio, kanonikopoiisi, ktirioXorou, kwdApoDiefthynsi, omadopoiisi,
} from '../../public/v3/lista_akiniton.js';
import { monadikaKtiria } from '../../public/v3/idio_ktirio.js';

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
  { kod: 'K-QQ-2.03', n: 'Διαμέρισμα Κ2.3', ifc: 'IfcSpace.INTERNAL', f: '2', zoni: 'K-QQ-2.03' },
  { kod: 'K-QQ-2.03-01', n: 'Σαλόνι', ifc: 'IfcSpace.INTERNAL', f: '2', zoni: 'K-QQ-2.03' },      // δωμάτιο: όχι
  { kod: 'K-QQ-2.01 ΗΜ-1', ifc: 'IfcSpace.USERDEFINED', f: '2', zoni: 'K-QQ-2.01' },             // ημιυπαίθριος: όχι
  { kod: 'K-QQ-2.01', n: 'Διαμέρισμα Κ2.1', ifc: 'IfcSpace.INTERNAL', f: '2', zoni: 'K-QQ-2.01' },
  { kod: 'K-QQ-10.01', n: 'Μεζονέτα', ifc: 'IfcSpace.INTERNAL', f: '3', zoni: 'K-QQ-10.01' },
  { kod: 'K-QQ-10.01', n: 'Μεζονέτα', ifc: 'IfcSpace.INTERNAL', f: '2', zoni: 'K-QQ-10.01' },
  { kod: 'K-QQ-1.01', n: 'Διαμέρισμα Κ1.1', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: 'K-QQ-1.01' },
  { kod: 'N-QQ-0.01', n: 'Κατάστημα', ifc: 'IfcSpace.INTERNAL', f: '0', zoni: 'N-QQ-0.01' },
  { kod: 'K-QQ-9.01', n: 'Εκτός ευρετηρίου', ifc: 'IfcSpace.INTERNAL', f: '9', zoni: 'K-QQ-9.01' },
  { kod: 'K-QQ-1', n: 'Τοίχος', ifc: 'IfcWall', f: '1', zoni: 'K-QQ-1' },                       // όχι χώρος
  { kod: 'K-QQ-1.02', n: 'Χωρίς όροφο', ifc: 'IfcSpace.INTERNAL', f: null, zoni: 'K-QQ-1.02' },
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
  assert.equal(ktirioXorou({ kod: 'K-QQ-1.01' }), 'K');
  assert.equal(ktirioXorou({ kod: 'X', ktirio: 'Ν' }), 'Ν');
  assert.equal(ktirioXorou({ kod: 'XYZ' }), '');
  assert.equal(etiketaOrofou({ id: '0', onoma: 'Ισόγειο' }), 'Ισόγειο');
  assert.equal(etiketaOrofou(null, '4'), 'Όροφος 4');
});

test('η λίστα: ταξινόμηση κτίριο → όροφος του ευρετηρίου → κωδικός αριθμητικά, μεζονέτα μία φορά', () => {
  const l = akinitaApoXorous(XOROI, EURETIRIO);
  assert.deepEqual(l.map(a => a.kwd), ['K-QQ-1.01', 'K-QQ-2.01', 'K-QQ-2.03', 'K-QQ-10.01', 'N-QQ-0.01']);
  const m = l.find(a => a.kwd === 'K-QQ-10.01');
  assert.deepEqual(m.orofoi, ['2', '3']);
  assert.equal(m.orofos, '2');
  assert.equal(m.etiketaOrofou, 'Β όροφος');
  assert.equal(l[0].etiketaOrofou, 'Όροφος 1');
  // Χωρίς ευρετήριο: και ο όροφος 9.
  assert.ok(akinitaApoXorous(XOROI).some(a => a.kwd === 'K-QQ-9.01'));
  assert.deepEqual(akinitaApoXorous(null), []);
});

test('ομαδοποίηση ανά κτίριο και όροφο', () => {
  const g = omadopoiisi(akinitaApoXorous(XOROI, EURETIRIO));
  assert.deepEqual(g.map(k => k.ktirio), ['K', 'N']);
  assert.deepEqual(g[0].orofoi.map(o => [o.orofos, o.etiketa, o.akinita.length]), [['1', 'Όροφος 1', 1], ['2', 'Β όροφος', 3]]);
  assert.equal(g[1].orofoi[0].etiketa, 'Ισόγειο');
});

test('αναζήτηση χωρίς τόνους, με ελληνικά ή λατινικά γράμματα, όλες οι λέξεις', () => {
  const l = akinitaApoXorous(XOROI, EURETIRIO);
  assert.equal(kanonikopoiisi('  Διαμέρισμα   Κ2 '), kanonikopoiisi('διαμερισμα k2'));
  assert.deepEqual(monadikaKtiria(['Χ', 'x', ' Χ ', 'Ψ']), ['Χ', 'Ψ'], 'κάθε κτίριο μία φορά, με την πρώτη γραφή του');
  assert.deepEqual(anazitisi(l, 'κ2.3').map(a => a.kwd), ['K-QQ-2.03']);       // «κ» ελληνικό = «k» λατινικό
  assert.deepEqual(anazitisi(l, 'καταστημα').map(a => a.kwd), ['N-QQ-0.01']);
  assert.deepEqual(anazitisi(l, 'ισογειο').map(a => a.kwd), ['N-QQ-0.01']);
  assert.deepEqual(anazitisi(l, 'διαμερισμα 2.01').map(a => a.kwd), ['K-QQ-2.01']);
  assert.equal(anazitisi(l, '').length, l.length);
  assert.deepEqual(anazitisi(l, 'ζζζ'), []);
  assert.equal(idioKtirio('Κ', 'K'), true);
  assert.equal(idioKtirio('Ν', 'K'), false);
});

test('προηγούμενο / επόμενο: null στα άκρα και για άγνωστο κωδικό', () => {
  const l = akinitaApoXorous(XOROI, EURETIRIO);
  assert.equal(geitonas(l, 'K-QQ-2.01', 1), 'K-QQ-2.03');
  assert.equal(geitonas(l, 'K-QQ-2.01', -1), 'K-QQ-1.01');
  assert.equal(geitonas(l, 'K-QQ-1.01', -1), null);
  assert.equal(geitonas(l, 'N-QQ-0.01', 1), null);
  assert.equal(geitonas(l, 'ΑΓΝΩΣΤΟ', 1), null);
});

test('διεύθυνση: αλλάζει μόνο το ?akinito=', () => {
  const h = 'https://x.web.app/meleti.html?ergo=pagonis&akinito=K-QQ-1.01#k';
  assert.equal(kwdApoDiefthynsi(h), 'K-QQ-1.01');
  const n = new URL(diefthynsiAkinitou(h, 'K-QQ-2.03'));
  assert.equal(n.searchParams.get('ergo'), 'pagonis');
  assert.equal(n.searchParams.get('akinito'), 'K-QQ-2.03');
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

// --- Κ-099: ένα ακίνητο ανά ζώνη, όπως το `akinita` του ευρετηρίου (montelo_3d_glb.py, xoroi_glb)
const ZONES = [
  { kod: 'K-QQ-1.01-01', n: 'Σαλόνι', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: 'K-QQ-1.01', zoni_eidos: 'ΑΚΙΝΗΤΟ', ktirio: 'Κ' },
  { kod: 'K-QQ-1.01', n: 'Διαμέρισμα Κ1.1', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: 'K-QQ-1.01', zoni_eidos: 'ΑΚΙΝΗΤΟ', ktirio: 'Κ' },
  { kod: 'K-QQ-1.02-01', n: 'Υπνοδωμάτιο', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: 'K-QQ-1.02', zoni_eidos: 'ΑΚΙΝΗΤΟ' },   // μόνο δωμάτια
  { kod: 'K-QQ-1.02-02', n: 'Λουτρό', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: 'K-QQ-1.02', zoni_eidos: 'ΑΚΙΝΗΤΟ' },
  { kod: 'K-QQ-1', n: 'Κλιμακοστάσιο', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: 'K-QQ', zoni_eidos: 'ΚΟΙΝΟΧΡΗΣΤΟ' },      // όχι ακίνητο
  { kod: 'K-QQ-2.01', n: 'Διαμέρισμα Κ2.1', ifc: 'IfcSpace.INTERNAL', f: '2', zoni: 'K-QQ-2.01' },                       // χωρίς είδος: ναι
  { kod: 'Χ', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: '../x', zoni_eidos: 'ΑΚΙΝΗΤΟ' },                                    // εκτός μορφής
  { kod: 'Y', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: '<img>' },
  { kod: 'Z', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: '' },
  { kod: 'K-QQ-1', ifc: 'IfcWall', f: '1', zoni: 'K-QQ-1.03', zoni_eidos: 'ΑΚΙΝΗΤΟ' },                                  // όχι χώρος
];
// Η ανοχή χωρίς είδος εδώ προσομοιώνει τον κώδικά μας (akinitaApoXorous/xorosZonisAkinitou), όχι τον exporter·
// ο πραγματικός exporter (montelo_3d_glb.py:331 του pagonis-bim) δεν έχει αυτή την ανοχή, μετράει μόνο
// zoni_eidos === 'ΑΚΙΝΗΤΟ'. Άρα: akinita = πλήθος διαφορετικών zoni των χώρων-ακινήτων, με την ανοχή μας.
const akinitaEuretiriou = fs => new Set(fs.filter(f => /^IfcSpace/.test(f.ifc) && f.zoni && /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,59}$/u.test(f.zoni)
  && (f.zoni_eidos == null || f.zoni_eidos === 'ΑΚΙΝΗΤΟ')).map(f => f.zoni)).size;

test('Κ-099: ένα ακίνητο ανά ζώνη· όροφος, κτίριο, όνομα από τον χώρο kod === zoni, αλλιώς από τον πρώτο της ζώνης', () => {
  const l = akinitaApoXorous(ZONES, EURETIRIO);
  assert.deepEqual(l.map(a => a.kwd), ['K-QQ-1.01', 'K-QQ-1.02', 'K-QQ-2.01']);   // «Κ» ελληνικό = «K» λατινικό στη σύγκριση
  const a11 = l.find(a => a.kwd === 'K-QQ-1.01');
  assert.equal(a11.onoma, 'Διαμέρισμα Κ1.1');
  assert.equal(a11.ktirio, 'Κ');
  const a12 = l.find(a => a.kwd === 'K-QQ-1.02');
  assert.equal(a12.onoma, '', 'ζώνη μόνο με δωμάτια: κενό όνομα, φαίνεται μόνο ο κωδικός');
  assert.equal(a12.ktirio, 'K');
  assert.equal(a12.orofos, '1');
  assert.equal(xorosZonisAkinitou(ZONES[4]), false, 'κοινόχρηστη ζώνη');
  assert.equal(xorosZonisAkinitou(ZONES[6]), false, '../x');
  assert.equal(xorosZonisAkinitou(ZONES[7]), false, '<img>');
  assert.equal(xorosZonisAkinitou(ZONES[8]), false, 'κενό');
});

test('Μεζονέτα μόνο με δωμάτια (κανένας χώρος kod === zoni) κρατά όλους τους ορόφους της ζώνης', () => {
  const monoDomatia = [
    { kod: 'K-QQ-5.01-01', n: 'Υπνοδωμάτιο', ifc: 'IfcSpace.INTERNAL', f: '1', zoni: 'K-QQ-5.01', zoni_eidos: 'ΑΚΙΝΗΤΟ' },
    { kod: 'K-QQ-5.01-02', n: 'Σαλόνι', ifc: 'IfcSpace.INTERNAL', f: '2', zoni: 'K-QQ-5.01', zoni_eidos: 'ΑΚΙΝΗΤΟ' },
  ];
  const l = akinitaApoXorous(monoDomatia, EURETIRIO);
  assert.equal(l.length, 1);
  assert.deepEqual(l[0].orofoi, ['1', '2']);
  assert.equal(l[0].orofos, '1');
  assert.equal(l[0].onoma, '');
});

test('Κ-099: το μήκος της λίστας ισούται με το akinita του ευρετηρίου', async () => {
  // (όπως ο exporter, κάθε χώρος έχει όροφο `f`)
  for (const fs of [ZONES, XOROI.filter(f => f.f != null)]) assert.equal(akinitaApoXorous(fs).length, akinitaEuretiriou(fs));
  const b = glb(ZONES);
  const euretirio = { ...EURETIRIO, xoroi: { sha256: sha(b), akinita: akinitaEuretiriou(ZONES) } };
  const l = await fortoseAkinita({ index: async () => euretirio, pigi: async () => ({ sha: sha(b), b64: b.toString('base64') }) });
  assert.equal(l.length, euretirio.xoroi.akinita);
});
