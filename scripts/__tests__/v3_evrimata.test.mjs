// ΣΥΝ-01 (#56), φάση 4: σοβαρότητα και υπεύθυνος ανά εύρημα της σελίδας ελέγχων → θέμα BCF 3.0.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SOVAROTITA_KATASTASIS, YPEFTHYNOS_PROEPILOGI, sovarotitaApoKatastasi, themaApoElegxo, ypefthynosElegxou, guidEvrimatos, syngxronismosEvrimaton, KATASTASI_DIORTHOMENOU } from '../../public/v3/evrimata.js';
import { EIDIKOTITES, SOVAROTITES, KATASTASEIS, GUID_RE, markupXml } from '../../public/v3/themata.js';

const GUID = '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b';
const vasi = (allo = {}) => ({
  elegxos: { id: 'nok', arthro: 'ΝΟΚ (ν. 4067/2012) άρθρο 11', eidikotita: 'Α' },
  katastasi: 'fail', titlos: 'Υπέρβαση κάλυψης', syggrafeas: 'Έλεγχος ΝΟΚ', guid: GUID, dimiourgia: '2026-12-20T10:00:00.000Z', ...allo,
});

test('κατάσταση → σοβαρότητα: σταθερή, μόνο fail / warn είναι ευρήματα', () => {
  assert.deepEqual(SOVAROTITA_KATASTASIS, { fail: 'Κρίσιμο', warn: 'Σημαντικό' });
  assert.ok(Object.isFrozen(SOVAROTITA_KATASTASIS));
  assert.equal(sovarotitaApoKatastasi('fail'), 'Κρίσιμο');
  assert.equal(sovarotitaApoKatastasi('warn'), 'Σημαντικό');
  for (const st of ['ok', 'info', 'na', 'FAIL', 'αποτυχία', '', null, undefined, 3, 'toString', '__proto__']) assert.equal(sovarotitaApoKatastasi(st), null, String(st));
  for (const s of Object.values(SOVAROTITA_KATASTASIS)) assert.ok(SOVAROTITES.includes(s));
});

test('υπεύθυνος: η ειδικότητα του ελέγχου, αλλιώς ο αρχιτέκτονας (Α)', () => {
  assert.equal(YPEFTHYNOS_PROEPILOGI, 'Α');
  assert.ok(EIDIKOTITES.includes(YPEFTHYNOS_PROEPILOGI));
  for (const e of EIDIKOTITES) assert.equal(ypefthynosElegxou({ eidikotita: e }), e);
  assert.equal(ypefthynosElegxou({ eidikotita: ' S ' }), 'S');
  for (const e of [undefined, null, '', 'Χ', 'Η', 's', 5]) assert.equal(ypefthynosElegxou({ eidikotita: e }), 'Α', String(e));
  assert.equal(ypefthynosElegxou(null), 'Α');
});

test('θέμα από έλεγχο: έγκυρο BCF, τύπος «Έλεγχος», «Ανοιχτό», κανόνας = κωδικός + άρθρο', () => {
  const t = themaApoElegxo(vasi({ elegxos: { id: 'dom', arthro: 'ΝΟΚ άρθρο 12', eidikotita: 'S', syndesmoi: ['https://www.et.gr/'] } }));
  assert.equal(t.typos, 'Έλεγχος');
  assert.equal(t.katastasi, 'Ανοιχτό');
  assert.equal(t.sovarotita, 'Κρίσιμο');
  assert.equal(t.ypefthynos, 'S');
  assert.deepEqual(t.kanonas, { kodikos: 'dom', arthro: 'ΝΟΚ άρθρο 12', syndesmoi: ['https://www.et.gr/'] });
  const x = markupXml(t);
  assert.match(x, /<Topic Guid="3f2b8c1e-[^"]+" TopicType="Έλεγχος" TopicStatus="Ανοιχτό">/);
  assert.match(x, /<Priority>Κρίσιμο<\/Priority>/);
  assert.match(x, /<AssignedTo>S<\/AssignedTo>/);
  assert.equal(themaApoElegxo(vasi({ katastasi: 'warn' })).sovarotita, 'Σημαντικό');
  assert.equal(themaApoElegxo(vasi({ elegxos: { id: 'nok', arthro: 'ΝΟΚ άρθρο 11' } })).ypefthynos, 'Α');
});

test('κανένα θέμα: όχι εύρημα, άγνωστη κατάσταση, χωρίς κανόνα ή άρθρο', () => {
  for (const katastasi of ['ok', 'info', 'na', 'άγνωστη', undefined]) assert.equal(themaApoElegxo(vasi({ katastasi })), null, String(katastasi));
  assert.equal(themaApoElegxo(vasi({ elegxos: null })), null);
  assert.equal(themaApoElegxo(vasi({ elegxos: { id: 'nok' } })), null, 'χωρίς άρθρο');
  assert.equal(themaApoElegxo(vasi({ elegxos: { id: '', arthro: 'ΝΟΚ άρθρο 11' } })), null, 'χωρίς κωδικό');
  assert.equal(themaApoElegxo(vasi({ elegxos: { id: 'nok', arthro: 'x', syndesmoi: ['javascript:alert(1)'] } })), null, 'άκυρος σύνδεσμος');
  assert.equal(themaApoElegxo(vasi({ titlos: ' ' })), null, 'χωρίς τίτλο');
});

test('σταθερό GUID ευρήματος: ίδιο για ίδιο (έργο, κανόνας, θέση), διαφορετικό αλλιώς, έγκυρο BCF', () => {
  const g = guidEvrimatos('Έργο 1', 'nok', 'Α΄ όροφος');
  assert.match(g, GUID_RE);
  assert.equal(g[14], '8');                                   // UUID έκδοσης 8 (RFC 9562)
  assert.ok('89ab'.includes(g[19]));                          // variant 10xx
  assert.equal(guidEvrimatos('Έργο 1', 'nok', 'Α΄ όροφος'), g);
  assert.equal(guidEvrimatos(' Έργο 1 ', 'nok ', 'Α΄ όροφος'), g);   // κενά άκρων δεν μετράνε
  assert.equal(guidEvrimatos('Έργο  1', 'nok', 'Α΄\tόροφος'), g);      // εσωτερικά κενά → ένα
  assert.equal(guidEvrimatos('Έργο 1', 'nok', 'Α΄ όροφος'.normalize('NFD')), g);   // NFD ≡ NFC
  assert.equal(guidEvrimatos('Έργο', 'nok', 1), guidEvrimatos('Έργο', 'nok', '1'));   // αριθμός ≡ κείμενο
  const alla = [guidEvrimatos('Έργο 2', 'nok', 'Α΄ όροφος'), guidEvrimatos('Έργο 1', 'dom', 'Α΄ όροφος'), guidEvrimatos('Έργο 1', 'nok', 'Β΄ όροφος'),
    guidEvrimatos('Έργο 1', 'no', 'kΑ΄ όροφος')];   // ίδια συνένωση, άλλα πεδία
  assert.equal(new Set([g, ...alla]).size, 5);
  for (const x of [['', 'nok', 'Α'], ['Έ', null, 'Α'], ['Έ', 'nok', undefined], ['Έ', 'nok', {}]]) assert.equal(guidEvrimatos(...x), null);
  // πολλές θέσεις, καμία σύγκρουση
  const s = new Set(); for (let i = 0; i < 5000; i++) s.add(guidEvrimatos('Έργο', 'k' + (i % 50), 'θ' + i)); assert.equal(s.size, 5000);
});

test('επανέλεγχος: νέο → νέο θέμα· ίδιο → κρατά τις αλλαγές του χρήστη· χάθηκε → Προς έλεγχο· ξαναφάνηκε → Ανοιχτό', () => {
  assert.ok(KATASTASEIS.includes(KATASTASI_DIORTHOMENOU));
  const gid = th => guidEvrimatos('Έργο', 'nok', th);
  const evr = (th, allo = {}) => themaApoElegxo(vasi({ guid: gid(th), ...allo }));
  // 1ος έλεγχος: δύο ευρήματα
  let r = syngxronismosEvrimaton([], [evr('Α'), evr('Β')]);
  assert.deepEqual(r.nea, [gid('Α'), gid('Β')]); assert.equal(r.themata.length, 2);
  // ο χρήστης: το Α «Σε εξέλιξη» στον S με περιγραφή· το Β κλειστό
  let themata = r.themata.map(t => t.guid === gid('Α') ? { ...t, katastasi: 'Σε εξέλιξη', ypefthynos: 'S', perigrafi: 'το βλέπει ο στατικός' } : { ...t, katastasi: 'Κλειστό' });
  const xeiro = { ...evr('Χ'), guid: '11111111-2222-4333-8444-555555555555', typos: 'Πρόβλημα', katastasi: 'Ανοιχτό' };
  themata.push(xeiro);
  // 2ος έλεγχος: το Α τώρα warn με άλλο τίτλο, το Β ξαναφάνηκε, νέο Γ
  r = syngxronismosEvrimaton(themata, [evr('Α', { katastasi: 'warn', titlos: 'Οριακή κάλυψη' }), evr('Β'), evr('Γ')]);
  const ana = Object.fromEntries(r.themata.map(t => [t.guid, t]));
  assert.equal(r.themata.length, 4);
  assert.deepEqual(r.enimerosi, [gid('Α')]); assert.deepEqual(r.epananoigma, [gid('Β')]); assert.deepEqual(r.nea, [gid('Γ')]); assert.deepEqual(r.prosElegxo, []);
  assert.equal(ana[gid('Α')].katastasi, 'Σε εξέλιξη'); assert.equal(ana[gid('Α')].ypefthynos, 'S'); assert.equal(ana[gid('Α')].perigrafi, 'το βλέπει ο στατικός');
  assert.equal(ana[gid('Α')].sovarotita, 'Σημαντικό'); assert.equal(ana[gid('Α')].titlos, 'Οριακή κάλυψη');
  assert.equal(ana[gid('Β')].katastasi, 'Ανοιχτό');
  assert.deepEqual(ana[xeiro.guid], xeiro);                                 // χειροκίνητο: ανέγγιχτο
  // 3ος έλεγχος: τίποτα δεν βρέθηκε → τα ανοιχτά «Προς έλεγχο» (όχι αυτόματο κλείσιμο), το χειροκίνητο μένει
  const prin = structuredClone(r.themata);
  const r3 = syngxronismosEvrimaton(r.themata, []);
  assert.deepEqual(r3.prosElegxo.sort(), [gid('Α'), gid('Β'), gid('Γ')].sort());
  assert.ok(r3.themata.filter(t => t.typos === 'Έλεγχος').every(t => t.katastasi === KATASTASI_DIORTHOMENOU));
  assert.equal(r3.themata.find(t => t.guid === xeiro.guid).katastasi, 'Ανοιχτό');
  assert.deepEqual(r.themata, prin);                                         // η είσοδος δεν άλλαξε
  // 4ος: πάλι τίποτα → κανένα νέο «Προς έλεγχο», καμία αλλαγή
  const r4 = syngxronismosEvrimaton(r3.themata, []);
  assert.deepEqual(r4.prosElegxo, []); assert.deepEqual(r4.themata, r3.themata);
  // ό,τι δεν είναι έγκυρο θέμα «Έλεγχος» περνά αυτούσιο (ποτέ σβήσιμο)· διπλό: μετρά το πρώτο, το επόμενο αυτούσιο
  const allo = { v: 1, thema: { guid: gid('Ζ') }, opseis: [{ id: 'o1' }], sxolia: [{ keimeno: 'δες το' }] };   // θέμα 3D (themata_bcf)
  const entoli = { entoli: 'Διαγραφή', guid: gid('Α') };
  const proto = { ...r3.themata.find(t => t.guid === gid('Α')), extra: 'κρατιέται' };
  const deftero = { ...proto, titlos: 'διπλό' };
  const r5 = syngxronismosEvrimaton([null, { a: 1 }, allo, entoli, proto, deftero], [null, evr('Α'), evr('Α', { titlos: 'δεύτερο' })]);
  assert.equal(r5.themata.length, 6);
  assert.equal(r5.themata[0], null); assert.deepEqual(r5.themata[1], { a: 1 });
  assert.equal(r5.themata[2], allo); assert.equal(r5.themata[3], entoli); assert.equal(r5.themata[5], deftero);
  assert.equal(r5.themata[4].extra, 'κρατιέται'); assert.equal(r5.themata[4].titlos, 'Υπέρβαση κάλυψης');   // πρώτο εύρημα μετρά
  assert.deepEqual(r5.epananoigma, [gid('Α')]); assert.deepEqual(r5.nea, []);
});
