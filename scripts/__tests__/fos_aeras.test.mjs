// ΦΩΣ-ΑΕΡΑΣ-01: η μορφή «φωτισμός και αερισμός ανά χώρο» (public/v3/fos_aeras.js). Έλεγχος αρχείου, ένωση, κατάσταση, κείμενα.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, test } from 'node:test';
import * as F from '../../public/v3/fos_aeras.js';
import { SHA_PSI, SHA_X, aerismos, fotismos, gid } from './fos_aeras_pseytika.mjs';

const S = gid('SALONI'), L = gid('LOUTRO'), K = gid('SKALA'), A = gid('APOTHIKI');
const me = f => { const d = fotismos(); f(d); return F.elegxeArxeio(d); };
const enomena = () => F.enose(fotismos(), aerismos()).dedomena;

describe('έλεγχος αρχείου', () => {
  test('οι δύο φανταστικές μελέτες είναι σωστές', () => {
    assert.deepEqual([F.elegxeArxeio(fotismos()), F.elegxeArxeio(aerismos())], [[], []]);
  });
  test('η κατάσταση δεν μπορεί να διαφωνεί με την τιμή, το όριο και το αν η διάταξη είναι υποχρεωτική', () => {
    const s = d => d.xoroi[S].elegxoi[0], l = d => d.xoroi[L].elegxoi[0];
    assert.match(me(d => { s(d).katastasi = 'entaxei'; }).join(), /8\.8 δεν τηρεί το όριο 10 .*υποχρεωτική, άρα ektos/);
    assert.match(me(d => { s(d).katastasi = 'prosoxi'; s(d).simeiosi = 'οριακό'; }).join(), /άρα ektos και όχι prosoxi/, 'παράβαση δεν μαλακώνει σε κίτρινο');
    assert.match(me(d => { l(d).katastasi = 'ektos'; }).join(), /είναι σύσταση, άρα prosoxi και όχι ektos/, 'σύσταση δεν γίνεται κόκκινη');
    assert.match(me(d => { d.xoroi[K].elegxoi[0].katastasi = 'ektos'; }).join(), /τηρεί το όριο 1, δεν είναι ektos/);
    assert.match(me(d => { d.xoroi[A].elegxoi[0].timi = 5; d.xoroi[A].elegxoi[0].orio = 4; }).join(), /δεν είναι den_elegxthike/);
  });
  test('κάθε χώρος απαντά σε όλους τους κωδικούς της μελέτης, μία φορά', () => {
    assert.match(me(d => { d.xoroi[S].elegxoi.pop(); }).join(), /καμία απάντηση για isxys_fotismou/);
    assert.match(me(d => { d.xoroi[S].den_apaitountai.push({ kodikos: 'isxys_fotismou', logos: 'x' }); }).join(), /πάνω από μία απάντηση για isxys_fotismou/);
    assert.match(me(d => { d.xoroi[S].elegxoi.push({ ...aerismos().xoroi[S].elegxoi[0] }); }).join(), /τον κωδικό τον γράφει η άλλη μελέτη/);
  });
  test('ποσοστό γραμμένο ως 0.1, ανύπαρκτο άρθρο, λάθος GlobalId και μη δυσμενέστερη ανάλυση πιάνονται', () => {
    assert.match(me(d => { Object.assign(d.xoroi[S].elegxoi[0], { orio: 0.1, analysi: undefined }); delete d.xoroi[S].elegxoi[0].analysi; }).join(), /γράφονται 10 και όχι 0\.10/);
    assert.match(me(d => { d.xoroi[S].elegxoi[0].diataxi = 'fot_allo'; }).join(), /«fot_allo» δεν υπάρχει στο diataxeis/);
    assert.match(me(d => { d.xoroi['σαλόνι'] = d.xoroi[S]; }).join(), /δεν είναι GlobalId/);
    assert.match(me(d => { Object.assign(d.xoroi[S].elegxoi[0], { timi: 14, katastasi: 'entaxei' }); }).join(), /δεν είναι το δυσμενέστερο/);
  });
});

describe('ένωση', () => {
  test('κατά GlobalId: όλοι οι έλεγχοι ενός χώρου μαζί', () => {
    const { dedomena: d, sfalmata, proeidopoiiseis } = F.enose(fotismos(), aerismos());
    assert.deepEqual([sfalmata, proeidopoiiseis], [[], []]);
    assert.deepEqual(d.xoroi[S].elegxoi.map(c => c.kodikos), ['fysikos_fotismos', 'stathmi_fotismou', 'isxys_fotismou', 'fysikos_aerismos', 'nopos_aeras']);
    assert.deepEqual(d.meletes, { fotismos: '2026-01-31', aerismos: '2026-01-31' });
    assert.equal(Object.keys(d.diataxeis).length, 5);
  });
  test('διαφωνία στοιχείων χώρου ή άλλο IFC σταματά· εμβαδό ως 0,01 m² περνά· χώρος που λείπει από τη μία = προειδοποίηση', () => {
    const x = (f, g = () => {}) => { const a = fotismos(), b = aerismos(); f(b); g(a); return F.enose(a, b); };
    assert.match(x(b => { b.xoroi[S].orofos = '3'; }).sfalmata.join(), /διαφέρει το orofos/);
    assert.match(x(b => { b.pigi.ktiria[0].sha256 = 'c'.repeat(64); }).sfalmata.join(), /άλλα αρχεία IFC/);
    assert.deepEqual(x(b => { b.xoroi[S].emvado_m2 = 20.01; }).sfalmata, []);
    assert.match(x(b => { b.xoroi[S].emvado_m2 = 20.03; }).sfalmata.join(), /διαφέρει το εμβαδό/);
    const l = x(b => { delete b.xoroi[A]; });
    assert.equal(l.sfalmata.length, 0); assert.match(l.proeidopoiiseis.join(), /Αποθήκη.*λείπει από τη μελέτη aerismos/);
  });
  test('μία μόνο μελέτη αρκεί· προσφέρονται μόνο τα δικά της σχήματα χρώματος', () => {
    const { dedomena } = F.enose(fotismos(), null);
    assert.deepEqual(F.sximataMeDedomena(dedomena).map(s => s.id), ['ola', 'fysiko_fos', 'stathmi_fotismou', 'isxys_fotismou']);
    assert.equal(F.sximataMeDedomena(enomena()).length, F.SXIMATA.length);
    assert.deepEqual(F.sximataMeDedomena(null), []);
  });
});

describe('κατάσταση και κείμενα', () => {
  const sx = id => F.SXIMATA.find(s => s.id === id).kodikoi;
  test('συνολικά η χειρότερη· ανά σχήμα μόνο οι δικοί του κωδικοί, και η σκάλα μαζί με τον φυσικό φωτισμό', () => {
    const d = enomena(), k = (g, id) => F.katastasiXorou(d.xoroi[g], sx(id));
    assert.deepEqual([S, L, K, A].map(g => k(g, 'ola')), ['ektos', 'prosoxi', 'entaxei', 'den_elegxthike']);
    assert.deepEqual([S, L, K, A].map(g => k(g, 'fysiko_fos')), ['ektos', 'den_apaiteitai', 'entaxei', 'den_apaiteitai']);
    assert.equal(k(S, 'fysikos_aeras'), 'entaxei');
    assert.equal(F.katastasiXorou(undefined), 'xoris_stoixeia');
    assert.deepEqual(F.plithiKatastaseon(['entaxei', 'ektos', 'entaxei', 'xoris_stoixeia']),
      [{ katastasi: 'ektos', plithos: 1 }, { katastasi: 'entaxei', plithos: 2 }, { katastasi: 'xoris_stoixeia', plithos: 1 }]);
  });
  test('γραμμές χώρου: τιμή, όριο με λέξη φοράς, άρθρο, παραδοχές, ανάλυση· σύσταση και «θέλει επιβεβαίωση» γράφονται', () => {
    const d = enomena(), g = F.grammesXorou(d.xoroi[S], d), l = F.grammesXorou(d.xoroi[L], d);
    assert.deepEqual([g[0].onoma, g[0].lexi, g[0].timi, g[0].orio], ['Φυσικός φωτισμός', 'Εκτός ορίου', '8,8 %', 'τουλάχιστον 10 %']);
    assert.deepEqual(g[0].diataxi, { arthro: 'άρθρο 0 §1', pigi: 'Φανταστικός κανονισμός', url: 'https://example.com/fos', sistasi: false, epivevaiosi: false });
    assert.deepEqual(g[0].analysi[1], { onoma: 'Κάτω από εξώστη', timi: '8,8 %', orio: 'τουλάχιστον 10 %' });
    assert.deepEqual(g.find(x => x.kodikos === 'stathmi_fotismou').paradoxes, ['Συντελεστής συντήρησης 0,5']);
    assert.equal(g.find(x => x.kodikos === 'isxys_fotismou').orio, 'έως 6 W/m²');
    assert.deepEqual([l[0].kodikos, l[0].lexi, l[0].timi, l[0].simeiosi], ['fysikos_fotismos', 'Δεν απαιτείται', '6,5 %', 'Έχει τεχνητό αερισμό']);
    const s = l.find(x => x.kodikos === 'stathmi_fotismou');
    assert.deepEqual([s.lexi, s.diataxi.sistasi, s.diataxi.epivevaiosi], ['Προσοχή (σύσταση)', true, true]);
  });
  test('κίτρινο που ΤΗΡΕΙ το όριο (παραδοχή προς επιβεβαίωση) δεν λέγεται «σύσταση»', () => {
    const f = fotismos(); Object.assign(f.xoroi[L].elegxoi[0], { timi: 210, simeiosi: 'Θέλει επιβεβαίωση' });
    assert.equal(F.grammesXorou(F.enose(f, null).dedomena.xoroi[L], f).find(x => x.kodikos === 'stathmi_fotismou').lexi, 'Προσοχή');
  });
  test('χώροι ακινήτου: από τον κωδικό ή από τα GlobalId της μελέτης, ποτέ κοινόχρηστα', () => {
    const d = enomena();
    assert.deepEqual(F.xoroiAkinitou(d, 'K-QQ-1.01').map(x => x.x.onoma), ['Λουτρό', 'Σαλόνι']);
    assert.deepEqual(F.xoroiAkinitou(d, 'K-QQ-9.09', [A]).map(x => x.gid), [A]);
    assert.deepEqual(F.xoroiAkinitou(d, ''), []);
  });
});

describe('έκδοση και ακεραιότητα', () => {
  const eur = (x, psi) => ({ pigi: { ktiria: [{ ktirio: 'Χ', sha256: x }, ...(psi ? [{ ktirio: 'Ψ', sha256: psi }] : [])] } });
  test('ίδιο IFC / άλλο IFC / άγνωστο, ανά κτίριο', () => {
    const d = enomena();
    assert.deepEqual(F.elegxosEkdosisFosAera(d, eur(SHA_X, SHA_PSI)), { katastasi: 'idia', ktiria: [], minima: '' });
    const alli = F.elegxosEkdosisFosAera(d, eur(SHA_X, SHA_X));
    assert.deepEqual([alli.katastasi, alli.ktiria], ['alli', ['Ψ']]); assert.match(alli.minima, /άλλη έκδοση του μοντέλου \(κτίριο Ψ\)/);
    assert.equal(F.elegxosEkdosisFosAera(d, eur(SHA_X, SHA_X), ['Χ']).katastasi, 'idia', 'μόνο το κτίριο του ακινήτου');
    assert.equal(F.elegxosEkdosisFosAera(d, eur(SHA_X)).katastasi, 'agnosti');
  });
  test('φόρτωση: λείπει → null· αλλοιωμένο, άλλο από του ευρετηρίου ή άλλη έκδοση σχήματος → σφάλμα', async () => {
    const sha256 = async b => createHash('sha256').update(b).digest('hex');
    const json = JSON.stringify(enomena()), sha = createHash('sha256').update(json).digest('hex');
    assert.equal(await F.fortoseFosAera(async () => { throw new Error('λείπει από τη βάση ο όροφος fos_aeras του μοντέλου 3D'); }, { sha256 }), null);
    await assert.rejects(F.fortoseFosAera(async () => { throw new Error('δίκτυο'); }, { sha256 }), /δίκτυο/);
    assert.equal(Object.keys((await F.fortoseFosAera(async () => ({ sha, json }), { sha256, shaEuretiriou: sha })).xoroi).length, 4);
    await assert.rejects(F.fortoseFosAera(async () => ({ sha, json: json.replace('8.8', '9.8') }), { sha256 }), /ακέραια/);
    await assert.rejects(F.fortoseFosAera(async () => ({ sha, json }), { sha256, shaEuretiriou: SHA_X }), /ακέραια/);
    await assert.rejects(F.fortoseFosAera(async () => ({ sha, json: '{"ekdosi_sximatos":1}' })), /έκδοση σχήματος 1/);
  });
});
