// Στατικά (ADR-0034): ο έλεγχος του αρχείου, τι γράφει η σελίδα, το ανέβασμα (scripts/statika.mjs) και οι κανόνες της βάσης.
// Φανταστικά δεδομένα (statika_fantastika.mjs). Ψεύτικο firebase στο PATH, καμία σύνδεση.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { filtraApo, filtrarismena, meFiltra, timesFiltron } from '../../public/filtra.js';
import { elegxosMontelou } from '../../public/leptomereies-simansi.js';
import { AGNOSTO, ENTOLES_STATIKON, aities, dysmenesteros, keimenoDysmenesterou, filtraStatikon, fyllaOplismou, koinaStoixeia, selidaStatikon, syndesmos3d, timiPros } from '../../public/statika.js';
import { EIDI, ELEGXOI, KATASTASEIS, ORIO_JSON, PIGES_ELEGXOU, SEIRA, SIMANSI, diavaseStatika, katastasiMelous, lathiSximatos, leipoun, metrisi, perilipsi } from '../../public/statika-koina.js';
import { diavaseSyndesmoStoixeiou } from '../../public/v3/syndesmos_stoixeiou.js';
import { thesiTouHash } from '../../public/v3/thesi_syndesmou.js';
import { EIKONIDIA } from '../../public/v3/eikonidia/sprite.js';
import { MITROO } from '../../public/v3/mitroo_entolon.js';
import { etoimase, idia } from '../statika.mjs';
import { KTIRIA_3D, fantastiko, gid, sha } from './statika_fantastika.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const ana = p => readFileSync(join(REPO, p), 'utf8');
const me = f => { const r = fantastiko(); f(r); return r; };
const M = (r, id) => r.meli.find(m => m.id === id);
const META = { ekdosi: 'abc123', anevike: '01/02/30, 12:10' };

test('σχήμα: δεκτό το φανταστικό αρχείο, και τα πλήθη ανά κτίριο με τη θεμελίωση και τα βοηθητικά χωριστά', () => {
  const r = diavaseStatika(JSON.stringify(fantastiko())), n = perilipsi(r, 'T1');
  assert.deepEqual(n.anodomi, { ektos: 3, prosoxi: 2, den_elegxthike: 1, entaxei: 3 });
  assert.deepEqual([n.themeliosi.ektos, n.voithitika.ektos], [1, 1], 'το βοηθητικό φαίνεται, αλλά δεν μετρά μαζί');
  assert.equal(metrisi(n.anodomi), '3 κόκκινα · 1 δεν ελέγχθηκε · 2 προσοχή · 3 εντάξει');
  assert.equal(SEIRA.map(k => KATASTASEIS[k].sima).join(), 'sfalma,prosoxi,gkri,ok');
});

// Ο κανόνας της σελίδας: κανένα μέλος δεν φαίνεται καλύτερο απ' ό,τι είναι.
for (const [onoma, f, re] of [
  ['μέλος χωρίς έλεγχο δηλωμένο εντάξει', r => { M(r, 'T1.Κ94.1').katastasi = 'entaxei'; }, /T1\.Κ94\.1: η κατάσταση «entaxei» δεν βγαίνει από τους ελέγχους, βγαίνει «den_elegxthike»/],
  ['τιμή πάνω από το όριο δηλωμένη εντάξει', r => { const m = M(r, 'T1.Κ91.0'); m.katastasi = 'entaxei'; m.elegxoi[0].katastasi = 'entaxei'; }, /T1\.Κ91\.0: nd: η κατάσταση/],
  ['κόκκινο μόνο από κωδικό, δηλωμένο εντάξει', r => { M(r, 'T1.Κ93.0').katastasi = 'entaxei'; }, /T1\.Κ93\.0: .*βγαίνει «ektos»/],
  ['βέλος πάνω από το όριο, δηλωμένο προσοχή', r => { M(r, 'T1.Π91.0').katastasi = 'prosoxi'; }, /T1\.Π91\.0: .*βγαίνει «ektos»/],
  ['προειδοποίηση δηλωμένη εντάξει', r => { M(r, 'T1.Δ91.1.0').katastasi = 'entaxei'; }, /T1\.Δ91\.1\.0: .*βγαίνει «prosoxi»/],
  ['λείπει υποχρεωτικός έλεγχος σε πράσινο', r => { M(r, 'T1.Κ92.0').elegxoi.pop(); }, /T1\.Κ92\.0: .*βγαίνει «den_elegxthike»/],
  ['τιμή χωρίς όριο δηλωμένη εντάξει', r => { M(r, 'T1.Κ92.0').elegxoi[0].orio = null; }, /T1\.Κ92\.0: nd: η κατάσταση «entaxei» δεν βγαίνει από την τιμή/],
  ['πράσινο μέλος με υποχρεωτικό έλεγχο χωρίς όριο', r => { Object.assign(M(r, 'T1.Κ92.0').elegxoi[0], { timi: 5, orio: null, katastasi: 'den_elegxthike' }); }, /T1\.Κ92\.0: η κατάσταση «entaxei» .*βγαίνει «den_elegxthike»/],
  ['υποχρεωτικός έλεγχος χωρίς όριο, και δεν γράφει γιατί', r => { M(r, 'T1.Δ1.1.-1').logos = null; }, /T1\.Δ1\.1\.-1: κάτι δεν ελέγχθηκε και δεν γράφει τον λόγο/],
  ['δεν ελέγχθηκε και δεν γράφει γιατί', r => { M(r, 'T1.Κ94.1').logos = null; }, /δεν γράφει τον λόγο/],
  ['κόκκινο που κρύβει ότι κάτι δεν διαβάστηκε', r => { M(r, 'T1.Δ1.2.-1').logos = null; }, /δεν γράφει τον λόγο/],
  ['ταίριασμα κάτω από το όριο που δίνει στοιχείο', r => { M(r, 'T1.Κ95.1').kalypsi = 0.4; }, /ταίριασμα «meriko» με κάλυψη 0\.4/],
  ['μερικό ταίριασμα δηλωμένο ακριβές', r => { M(r, 'T1.Κ95.1').tairiasma = 'nai'; }, /ταίριασμα «nai» με κάλυψη 0\.7/],
  ['χωρίς ταίριασμα αλλά με στοιχείο', r => { M(r, 'T1.Δ92.1.1').global_id = [gid(9)]; }, /στοιχεία στο 3D μόνο όταν υπάρχει ταίριασμα/],
  ['GlobalId που δεν στέκει', r => { M(r, 'T1.Κ92.0').global_id = ['9x']; }, /meli\[1\] T1\.Κ92\.0.*global_id/],
  ['κλειδί που λείπει', r => { delete M(r, 'T1.Κ92.0').skyrodema; }, /meli\[1\] T1\.Κ92\.0: λείπει ή δεν στέκει: skyrodema/],
  ['κενό κείμενο αντί για άγνωστο', r => { M(r, 'T1.Κ92.0').skyrodema = ''; }, /skyrodema/],
  ['τιμή ως κείμενο', r => { M(r, 'T1.Κ92.0').elegxoi[0].timi = '0.4'; }, /elegxoi\[0\].*timi/],
  ['πεδίο που δεν ξέρουμε', r => { M(r, 'T1.Κ92.0').egkrithike = true; }, /άγνωστο πεδίο: egkrithike/],
  ['είδος από το Object.prototype', r => { M(r, 'T1.Κ92.0').eidos = 'toString'; }, /eidos/],
  ['διπλό μέλος', r => { r.meli.push(structuredClone(r.meli[0])); }, /T1\.Κ91\.0: διπλό μέλος/],
  ['μέλος σε στάθμη που δεν υπάρχει', r => { M(r, 'T1.Κ92.0').stathmi = 7; }, /άγνωστο κτίριο ή στάθμη/],
  ['κτίριο χωρίς μέλη', r => { r.meli = r.meli.filter(m => m.ktirio !== 'T2'); }, /T2: κτίριο χωρίς μέλη/],
  ['παράμετρος που λείπει', r => { delete r.parametroi.kodikoi_xoris_elegxo; }, /parametroi\.kodikoi_xoris_elegxo/],
  ['παράμετρος χωρίς πηγή ούτε «χωρίς πηγή»', r => { r.parametroi.nd_kolona.pigi = ''; }, /parametroi\.nd_kolona.*pigi/],
  ['άλλη έκδοση σχήματος', r => { r.ekdosi_sximatos = 2; }, /περίμενα 1, βρήκα 2/],
  ['χωρίς μέλη', r => { r.meli = []; }, /meli/],
]) test(`απορρίπτεται ολόκληρο: ${onoma}`, () => assert.throws(() => diavaseStatika(JSON.stringify(me(f))), re));

test('σχήμα: ό,τι δεν είναι αντικείμενο ή JSON απορρίπτεται, και τα πολλά λάθη δεν γεμίζουν την οθόνη', () => {
  for (const x of [null, [], 'x', {}]) assert.equal(lathiSximatos(x).length, 1);
  assert.throws(() => diavaseStatika('{'), /μη έγκυρο JSON/);
  assert.throws(() => diavaseStatika(JSON.stringify(me(r => { for (const m of r.meli) m.melos = ''; }))), /και άλλα 1/);
});

test('κατάσταση: οι κωδικοί «δεν το έλεγξα» έρχονται από τις παραμέτρους, όχι από λίστα του κώδικα', () => {
  const m = { ...M(fantastiko(), 'T1.Κ93.0') };
  assert.equal(katastasiMelous(m, []), 'ektos');
  assert.equal(katastasiMelous(m, ['E9001']), 'den_elegxthike', 'ίδιες τιμές, ο κωδικός σημαίνει «χωρίς έλεγχο»');
  assert.equal(katastasiMelous({ ...m, minymata: [{ kodikos: 'I9001', keimeno: 'σημείωση' }] }, []), 'entaxei', 'μήνυμα I δεν αλλάζει κατάσταση');
});

test('κατάσταση: σε κάθε είδος, κάθε υποχρεωτικός έλεγχος που λείπει ή δεν έχει όριο κρατά το μέλος γκρι', () => {
  const YPOXREOTIKOI = { kolona: ['nd', 'kampsi', 'temnousa'], toixio: ['nd', 'kampsi', 'temnousa'], dokos: ['kampsi', 'temnousa_strepsi'], plaka: ['temnousa', 'velos'], themeliosi: ['tasi_edafous', 'fer_ikanotita'] };
  assert.deepEqual(Object.keys(YPOXREOTIKOI), Object.keys(EIDI));
  for (const [eidos, l] of Object.entries(YPOXREOTIKOI)) {
    const elegxoi = l.map(kodikos => ({ kodikos, timi: 0.5, orio: 1 })), k = e => katastasiMelous({ eidos, elegxoi: e, minymata: [] }, []);
    assert.equal(k(elegxoi), 'entaxei', eidos);
    for (const x of l) {
      assert.equal(k(elegxoi.filter(e => e.kodikos !== x)), 'den_elegxthike', `${eidos} χωρίς ${x}`);
      const xorisOrio = elegxoi.map(e => (e.kodikos === x ? { ...e, orio: null } : e));
      assert.equal(k(xorisOrio), 'den_elegxthike', `${eidos}: ${x} χωρίς όριο`);
      assert.deepEqual(leipoun({ eidos, elegxoi: xorisOrio }), [ELEGXOI[x].etiketa]);
    }
    assert.equal(k([...elegxoi, { kodikos: 'velos_diaxoristikon', timi: 9, orio: null }]), 'entaxei', 'προαιρετικός έλεγχος χωρίς όριο δεν αλλάζει την κατάσταση');
  }
  assert.equal(katastasiMelous({ eidos: 'plaka', elegxoi: [{ kodikos: 'temnousa', timi: 0.5, orio: 1 }, { kodikos: 'velos_ld', timi: 0.5, orio: 1 }], minymata: [] }, []), 'entaxei', 'για το βέλος αρκεί ένας από τους δύο');
});

// Δική μας πράξη δίπλα στον ίδιο έλεγχο του προγράμματος
const praxi = (kodikos, timi, orio, alla = {}) => ({ kodikos, timi, orio, monada: 'λόγος', syndyasmos: null, katastasi: timi > orio ? 'ektos' : 'entaxei', paradoxi: 'Φανταστική παραδοχή', pigi: 'diki_mas_praxi', ...alla });
const mePraxi = (...l) => me(r => { const m = M(r, 'T1.Κ92.0'); m.elegxoi.push(...l); if (l.some(e => e.katastasi === 'ektos')) m.katastasi = 'ektos'; });

test('δική μας πράξη: το μέλος παίρνει τη χειρότερη κατάσταση, και η πηγή γράφεται δίπλα στην τιμή', () => {
  const arxika = M(fantastiko(), 'T1.Κ92.0');
  assert.equal(arxika.katastasi, 'entaxei');
  for (const k of ['kampsi', 'velos', 'temnousa_strepsi']) {
    const r = diavaseStatika(JSON.stringify(mePraxi(praxi(k, 1.5, 1)))), m = M(r, 'T1.Κ92.0');
    assert.equal(keimenoDysmenesterou(m), `${ELEGXOI[k].etiketa} 1,5 / 1 (150 %) · δική μας πράξη`);
    assert.deepEqual(aities(m).map(a => [a.ti, a.pigi]), [[ELEGXOI[k].ti, 'δική μας πράξη']]);
  }
  assert.throws(() => diavaseStatika(JSON.stringify(me(r => { M(r, 'T1.Κ92.0').elegxoi.push(praxi('kampsi', 1.5, 1)); }))), /T1\.Κ92\.0: .*βγαίνει «ektos»/, 'δεν μένει πράσινο');
  assert.equal(M(diavaseStatika(JSON.stringify(mePraxi(praxi('velos', 0.5, 1)))), 'T1.Κ92.0').katastasi, 'entaxei');
  assert.equal(aities(M(fantastiko(), 'T1.Κ91.0'))[0].pigi, null, 'του προγράμματος: χωρίς πηγή');
});

test('δική μας πράξη: στη σελίδα φαίνεται στα κόκκινα και στη γραμμή του μέλους', () => {
  const { k, s } = selida(mePraxi(praxi('kampsi', 1.5, 1)));
  assert.ok(keimeno(k).includes(`${ELEGXOI.kampsi.ti}: 1,5 / 1 (150 %) · δική μας πράξη · Φανταστική παραδοχή`));
  s.anoixeOla();
  assert.ok(keimeno(k).includes('Κάμψη 1,5 / 1 (150 %) · δική μας πράξη'));
});

test('δική μας πράξη: θέλει τιμή, όριο και γνωστή πηγή, και δεν καλύπτει έλεγχο που λείπει από το πρόγραμμα', () => {
  const lathos = (...l) => lathiSximatos(mePraxi(...l)).join(' ');
  assert.match(lathos(praxi('velos', 3, null, { katastasi: 'den_elegxthike' })), /velos: δική μας πράξη χωρίς τιμή ή όριο/);
  for (const pigi of ['alli', '', null, 'toString']) assert.match(lathos(praxi('velos', 0.5, 1, { pigi })), /δεν στέκει: pigi/);
  const m = structuredClone(M(fantastiko(), 'T1.Κ92.0'));
  for (const e of m.elegxoi) if (e.kodikos === 'kampsi') e.pigi = 'diki_mas_praxi';
  assert.deepEqual(leipoun(m), [ELEGXOI.kampsi.etiketa]);
  assert.equal(katastasiMelous(m, []), 'den_elegxthike');
  assert.deepEqual(Object.keys(PIGES_ELEGXOU), ['diki_mas_praxi']);
});

test('τιμές: προς το όριο με ποσοστό, άγνωστο όπου λείπει, και τρία δεκαδικά όταν με δύο θα έμοιαζαν ίσα', () => {
  const t = (timi, orio, monada = 'λόγος') => timiPros({ timi, orio, monada });
  assert.deepEqual([t(0.72, 1), t(null, 1), t(180, null, 'kPa'), t(26.5, 24, 'mm'), t(0.402, 0.4)], ['0,72 / 1 (72 %)', AGNOSTO, '180 kPa, χωρίς όριο', '26,5 / 24 mm (110 %)', '0,402 / 0,4 (100,5 %)']);
  const r = fantastiko();
  assert.equal(dysmenesteros(M(r, 'T1.Κ91.0')).kodikos, 'nd');
  assert.equal(dysmenesteros(M(r, 'T1.Π91.0')).kodikos, 'velos', 'το κόκκινο πρώτα');
  assert.equal(dysmenesteros(M(r, 'T1.Κ94.1')), null);
  assert.deepEqual(['T1.Κ93.0', 'T1.Κ91.0', 'T1.Κ94.1'].map(id => keimenoDysmenesterou(M(r, id))), ['E9001: Φανταστικό λάθος: ο κορμός δεν επαρκεί', 'Αξονικό φορτίο (νd) 0,72 / 0,65 (111 %)', AGNOSTO], 'κόκκινο από κωδικό δεν εξηγείται με τιμή που είναι εντάξει');
  assert.deepEqual(aities(M(r, 'T1.Κ91.0')).map(a => a.ti), [ELEGXOI.nd.ti]);
  assert.deepEqual(aities(M(r, 'T1.Κ93.0')).map(a => a.ti), ['Φανταστικό λάθος: ο κορμός δεν επαρκεί'], 'κόκκινο μόνο από κωδικό: το κείμενο του προγράμματος');
  const lepti = { ...M(r, 'T1.Π92.0'), minymata: M(r, 'T1.Κ93.0').minymata, katastasi: 'ektos' };
  assert.deepEqual(aities(lepti).map(a => a.ti), ['Φανταστικό λάθος: ο κορμός δεν επαρκεί', ELEGXOI.velos_ld.ti], 'κόκκινο από κωδικό με κίτρινη τιμή δίπλα: πρώτα η αιτία του κόκκινου');
  // Τιμή χωρίς όριο: δεν είναι αιτία, και δεν μπαίνει μπροστά από έλεγχο που κρίθηκε
  const themelio = M(r, 'T1.Δ1.1.-1'), prasino = { ...themelio, elegxoi: [themelio.elegxoi[0], { ...themelio.elegxoi[1], timi: 0.4, katastasi: 'entaxei' }] };
  assert.deepEqual(aities(themelio).map(a => a.ti), [ELEGXOI.fer_ikanotita.ti]);
  assert.equal(dysmenesteros(prasino).kodikos, 'fer_ikanotita');
  assert.equal(keimenoDysmenesterou({ ...prasino, katastasi: 'den_elegxthike', elegxoi: [themelio.elegxoi[0]] }), 'Τάση εδάφους 180 kPa, χωρίς όριο');
});

test('σύνδεσμος στο 3D: ακριβές, μερικό, χωρίς στοιχείο, και πλάκα που μοιράζεται στοιχείο', () => {
  const r = fantastiko(), k = koinaStoixeia(r), s = id => syndesmos3d('dokimi', M(r, id), k);
  assert.deepEqual(s('T1.Κ91.0'), { href: `/?ergo=dokimi&provoli=3d#stoixeio=${encodeURIComponent(gid(100))}`, simeioseis: [] });
  assert.ok(s('T1.Κ91.0').href.includes('%24'), 'το $ του GlobalId κωδικοποιείται');
  assert.deepEqual(s('T1.Κ95.1').simeioseis, ['Η διατομή ή η θέση διαφέρει από το 3D']);
  assert.deepEqual(s('T1.Δ92.1.1'), { href: null, simeioseis: ['Χωρίς στοιχείο στο 3D'] });
  assert.deepEqual(s('T1.Π91.0').simeioseis, ['Φωτίζεται όλη η πλάκα του ορόφου']);
});

const AKRA = [4, 2.5, 6.2, 1, 2, 6];
const meMesa = (akra = AKRA, alla = {}) => me(r => { Object.assign(M(r, 'T1.Δ92.1.1'), { mesa_se: { global_id: gid(1), akra, ...alla } }); });

test('μέλος μέσα σε άλλο στοιχείο: ο σύνδεσμος ανοίγει αυτό που το περιέχει, με τη θέση του, και το λέει', () => {
  const s = r => syndesmos3d('dokimi', M(diavaseStatika(JSON.stringify(r)), 'T1.Δ92.1.1'), koinaStoixeia(r));
  const x = s(meMesa()), h = new URL(x.href, 'https://paradeigma.example').hash;
  assert.deepEqual([diavaseSyndesmoStoixeiou(h), thesiTouHash(h)], [[gid(1)], [1, 2, 6, 4, 2.5, 6.2]]);
  assert.match(x.simeioseis[0], /^Χωρίς δικό του στοιχείο στο 3D: .*περίγραμμα/);
  const y = s(meMesa(null));
  assert.equal(thesiTouHash(new URL(y.href, 'https://paradeigma.example').hash), null);
  assert.doesNotMatch(y.simeioseis[0], /περίγραμμα/);
});

test('μέλος μέσα σε άλλο στοιχείο: ό,τι δεν στέκει απορρίπτεται, και μέλος με δικό του στοιχείο δεν το γράφει', () => {
  for (const akra of [undefined, [1, 2, 3], [1, 2, 3, 1, 2, 3], [1, 2, 3, 4, 5, '6'], [1, 2, 3, 4, 5, 1e7]]) assert.match(lathiSximatos(meMesa(akra === undefined ? null : akra, akra === undefined ? { akra } : {})).join(' '), /mesa_se: .*akra/);
  assert.match(lathiSximatos(meMesa(AKRA, { global_id: 'x' })).join(' '), /mesa_se: .*global_id/);
  assert.match(lathiSximatos(meMesa(AKRA, { platos: 1 })).join(' '), /mesa_se: άγνωστο πεδίο: platos/);
  assert.match(lathiSximatos(me(r => { M(r, 'T1.Κ92.0').mesa_se = null; })).join(' '), /mesa_se/);
  assert.match(lathiSximatos(me(r => { M(r, 'T1.Κ92.0').mesa_se = { global_id: gid(1), akra: null }; })).join(' '), /μόνο για μέλος χωρίς δικό του στοιχείο/);
});

test('φίλτρα: στη διεύθυνση με πρόθεμα f_, αρνητική στάθμη, αναζήτηση χωρίς τόνους· ό,τι δεν υπάρχει αγνοείται', () => {
  const r = fantastiko(), F = filtraStatikon(r), y = timesFiltron(F, r.meli), ids = q => filtrarismena(F, r.meli, filtraApo(F, q, y), m => m.melos).map(m => m.id);
  assert.deepEqual(y.stathmi, ['-1', '0', '1']);
  assert.deepEqual(y.katastasi, ['ektos', 'prosoxi', 'den_elegxthike', 'entaxei']);
  assert.deepEqual(ids('?ergo=x&orofos=5&f_ktirio=T2'), ['T2.Κ91.0', 'T2.Δ91.1.0'], 'ο όροφος της άλλης σελίδας δεν κρύβει μέλη');
  assert.deepEqual(ids('?f_stathmi=-1'), ['T1.Δ1.1.-1', 'T1.Δ1.2.-1']);
  assert.deepEqual(ids('?f_katastasi=ektos&f_eidos=plaka&f_stathmi=99'), ['T1.Π91.0']);
  assert.deepEqual(ids('?f_q=ΚΟΛΟΝΕΣ+t2'), ['T2.Κ91.0'], 'κεφαλαία χωρίς τόνο βρίσκουν «Κολόνες»');
  assert.equal(meFiltra(F, '?ergo=x', filtraApo(F, '?f_ktirio=T2', y)), '?ergo=x&f_ktirio=T2');
});

// ---------- σελίδα, με ελάχιστο ψεύτικο DOM ----------
function riza() {
  const doc = { createElement(tag) {
    const e = { tagName: tag, ownerDocument: doc, children: [], attrs: {}, dataset: {}, akroates: {}, className: '', textContent: '', hidden: false,
      setAttribute(k, v) { e.attrs[k] = v; }, append(...c) { e.children.push(...c); }, replaceChildren(...c) { e.children = c; }, addEventListener(t, f) { e.akroates[t] = f; }, focus() { doc.estiasi = e; }, scrollIntoView() { doc.kylise = e; } };
    return e;
  } };
  return doc.createElement('div');
}
const ola = e => [e, ...e.children.flatMap(ola)];
const orata = e => (e.hidden ? [] : [e, ...e.children.flatMap(orata)]);
const keimeno = e => orata(e).map(x => x.textContent).filter(Boolean).join('\n');
function selida(r, { montela = () => 'idio', search = '?ergo=dokimi', fylla } = {}) {
  const k = riza(); let q = search;
  const s = selidaStatikon(k, r, { ergo: 'dokimi', montela, meta: META, search: () => q, allaxe: x => { q = x; }, fylla });
  return { k, s, q: () => q, koumpi: re => ola(k).find(e => e.tagName === 'button' && re.test(keimeno(e))) };
}

test('σελίδα: πρώτα η σήμανση, μετά τα κόκκινα με απλά λόγια, μετά όσα δεν ελέγχθηκαν· οι όροφοι κλειστοί', () => {
  const { k, s } = selida(fantastiko()), t = keimeno(k), thesi = x => { const i = t.indexOf(x); assert.ok(i >= 0, x); return i; };
  assert.equal(keimeno(k.children[0]), `${SIMANSI}.`);
  const seira = [SIMANSI, 'Κτίριο T1', '3 κόκκινα · 1 δεν ελέγχθηκε · 2 προσοχή · 3 εντάξει', 'Ίδιο μοντέλο με το 3D', 'Εκτός ορίου: 3', `${ELEGXOI.nd.ti}: 0,72 / 0,65 (111 %)`, 'Δεν ελέγχθηκαν: 1', 'Θεμελίωση: 1 για έλεγχο, και 1 σε βοηθητικά κομμάτια', 'Όλα τα μέλη: 13'].map(thesi);
  assert.deepEqual(seira, [...seira].sort((a, b) => a - b));
  for (const x of ['Κατεβαίνει στη μέση περισσότερο από το όριο: 26,5 / 24 mm (110 %)', 'Φανταστικό λάθος: ο κορμός δεν επαρκεί', 'Το πρόγραμμα δεν έλεγξε αυτή τη διατομή', 'Προσωρινά στοιχεία εδάφους', '01/02/2030 12:00 (ώρα αρχείου)', 'φανταστική διάταξη', 'χωρίς πηγή', 'kolona: IfcColumn']) thesi(x);
  assert.equal(orata(k).some(e => e.tagName === 'table'), false, 'κανένας πίνακας πριν ανοίξει όροφος');
  s.anoixeOla();
  assert.equal(orata(k).filter(e => e.tagName === 'table').length, 3, 'πριν από την εκτύπωση ανοίγουν όλοι');
  assert.equal(orata(k).filter(e => e.className === 'sk-grammi').length, 13);
});

test('σελίδα: ό,τι δεν διαβάστηκε γράφεται «άγνωστο», και κάθε χρώμα έχει λέξη', () => {
  const { k, s } = selida(fantastiko()); s.anoixeOla();
  const grammi = melos => ola(k).filter(e => e.className === 'sk-grammi').find(e => keimeno(e).startsWith(`${melos}\n`));
  assert.deepEqual(grammi('Κ95').children.slice(1, 4).map(keimeno), [AGNOSTO, AGNOSTO, `Διαμήκης ${AGNOSTO}`]);
  assert.equal(keimeno(grammi('Κ94').children[4]), AGNOSTO);
  assert.equal(keimeno(grammi('Κ94').children[5]), 'Δεν ελέγχθηκε');
  assert.equal(grammi('Κ94').children[5].children[0].className, 'k-sima k-sima--gkri', 'ποτέ πράσινο');
  for (const e of ola(k).filter(x => /k-sima--/.test(x.className))) assert.ok(e.textContent.length > 3);
  const b = ola(grammi('Κ92')).find(e => e.className === 'sk-melos');
  b.akroates.click({ stopPropagation() {} });
  assert.equal(b.attrs['aria-expanded'], 'true');
  assert.match(keimeno(k), /Κάμψη: \n0,72 \/ 1 \(72 %\) · συνδυασμός Σ:-z/);
});

test('φύλλο οπλισμού: σύνδεσμος στα κόκκινα και στον πίνακα, μόνο στα μέλη που το έχουν, και ποτέ σε φύλλο που λείπει', () => {
  const f = (id, meli, katigoria = 'oplismos', arxeio = `${id}.svg`) => ({ id, kodikos: `Κ-${id}`, onoma: 'φύλλο', arxeio, kataskevi: { katigoria, meli } });
  const fylla = fyllaOplismou([f('o1', ['T1.Κ91.0', 'T1.Κ92.0']), f('o2', ['T1.Κ92.0']), f('m1', ['T1.Κ95.1'], 'mpeta'), f('o3', ['T1.Κ95.1'], 'oplismos', null), { id: 'a1', arxeio: 'a.svg', kataskevi: null }]);
  assert.deepEqual([...fylla].map(([m, l]) => [m, l.map(x => x.id).join()]), [['T1.Κ91.0', 'o1'], ['T1.Κ92.0', 'o1,o2']]);
  const { k, s } = selida(fantastiko(), { fylla }); s.anoixeOla();
  const l = ola(k).filter(e => /sk-fyllo/.test(e.className)).map(e => `${e.textContent}|${e.href}`), o = n => `leptomereies.html?ergo=dokimi&sxedio=o${n}`;
  assert.deepEqual(l.sort(), [`Φύλλο οπλισμού|${o(1)}`, `Φύλλο οπλισμού|${o(1)}`, `Φύλλο οπλισμού 1|${o(1)}`, `Φύλλο οπλισμού 2|${o(2)}`].sort());
  assert.match(ola(k).find(e => /sk-fyllo/.test(e.className)).attrs['aria-label'], /Κ91.*Κ-o1/);
  const xoris = selida(fantastiko()); xoris.s.anoixeOla(); assert.equal(ola(xoris.k).some(e => /sk-fyllo/.test(e.className)), false);
});

test('σελίδα: με άλλο ή αβέβαιο μοντέλο κανένα πράσινο δεν μένει σκέτο «Εντάξει», και γράφεται πάνω πάνω', () => {
  const kt = k => [k], tou = pigi => k => elegxosMontelou({ ktiria: kt(k), montela: [{ ktirio: k, sha256: fantastiko().ktiria.find(x => x.ktirio === k).montelo.sha256 }] }, pigi);
  const lexeis = pigi => { const { k, s } = selida(fantastiko(), { montela: tou(pigi) }); s.anoixeOla(); return { k, l: new Set(ola(k).filter(e => /k-sima--/.test(e.className) && /^Εντάξει/.test(e.textContent)).map(e => `${e.textContent}|${e.className.split('--')[1]}`)) }; };
  assert.deepEqual([...lexeis(KTIRIA_3D).l], ['Εντάξει|ok']);
  const allo = lexeis([KTIRIA_3D[0], { ...KTIRIA_3D[1], sha256: sha('νεότερο') }]);
  assert.deepEqual([...allo.l].sort(), ['Εντάξει, σε άλλο μοντέλο|gkri', 'Εντάξει|ok'].sort(), 'μόνο το κτίριο που άλλαξε');
  assert.equal(allo.k.children[1].attrs.role, 'alert');
  assert.match(keimeno(allo.k.children[1]), /Κτίριο T2: \nΤο 3D άλλαξε/);
  assert.deepEqual([...lexeis(null).l], ['Εντάξει, μοντέλο χωρίς επιβεβαίωση|gkri']);
});

test('σελίδα: φίλτρο αλλάζει τη διεύθυνση, ανοίγει τους ορόφους, και ο καθαρισμός τα γυρίζει', () => {
  const { k, q, koumpi } = selida(fantastiko());
  const chip = re => ola(k).find(e => e.className === 'k-chip' && re.test(e.textContent));
  chip(/^T2 \(2\)/).akroates.click();
  assert.equal(q(), '?ergo=dokimi&f_ktirio=T2');
  assert.match(keimeno(k), /Δείχνει 2 από 13\./);
  assert.equal(orata(k).filter(e => e.className === 'sk-grammi').length, 2);
  assert.match(chip(/^Δοκάρια/).textContent, /\(1\)/, 'πόσα θα έμεναν με αυτό το φίλτρο');
  koumpi(/^Καθαρισμός φίλτρων$/).akroates.click();
  assert.equal(q(), '?ergo=dokimi');
  assert.equal(orata(k).some(e => e.tagName === 'table'), false);
});

test('σύνδεσμος από το 3D: ανοίγει τον όροφο και τη γραμμή, με GlobalId και όνομα μαζί· ό,τι δεν βρεθεί το λέει', () => {
  const anoixtes = k => orata(k).filter(e => e.className === 'sk-melos' && e.attrs['aria-expanded'] === 'true').map(e => e.textContent), alert = k => orata(k).some(e => e.attrs.role === 'alert');
  const a = selida(fantastiko());
  assert.equal(a.s.deixeMelos(`#stoixeio=${gid(101)}&melos=${encodeURIComponent('Κ92')}`), 1);
  assert.deepEqual([anoixtes(a.k), a.k.ownerDocument.estiasi.textContent, a.k.ownerDocument.kylise.textContent], [['Κ92'], 'Κ92', 'Κ92']);
  assert.equal(orata(a.k).filter(e => e.tagName === 'table').length, 1, 'μόνο ο όροφος του μέλους');
  a.s.deixeMelos(`#stoixeio=${gid(101)}`);
  assert.deepEqual(anoixtes(a.k), ['Κ92'], 'ο ίδιος σύνδεσμος ξανά δεν κλείνει τη γραμμή');

  const b = selida(fantastiko(), { search: '?ergo=dokimi&f_ktirio=T2' });
  assert.equal(b.s.deixeMelos(`#stoixeio=${gid(1)}`), 2, 'δύο μέλη στο ίδιο στοιχείο, και το φίλτρο δεν τα κρύβει');
  assert.deepEqual(anoixtes(b.k), ['Π91', 'Π92']);

  for (const h of [`#stoixeio=${gid(101)}&melos=XX`, `#stoixeio=${gid(999)}`]) {
    const c = selida(fantastiko());
    assert.equal(c.s.deixeMelos(h), 0);
    assert.deepEqual([anoixtes(c.k), alert(c.k)], [[], true], h);
  }
  const m = selida(meMesa());
  assert.equal(m.s.deixeMelos(`#stoixeio=${gid(1)}&melos=${encodeURIComponent('Δ92.1')}`), 1, 'από την κάρτα της πλάκας που την περιέχει');
  assert.deepEqual(anoixtes(m.k), ['Δ92.1']);
  for (const h of ['', '#kati']) { const c = selida(fantastiko()); c.s.deixeMelos(h); assert.equal(alert(c.k), false, 'χωρίς σύνδεσμο κανένα μήνυμα'); }
});

test('σελίδα: ποτέ markup από δεδομένα, κανένα inline script, κάθε id υπάρχει, εντολές στο σχήμα του μητρώου', () => {
  const html = ana('public/statika.html');
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)|\son[a-z]+=|<iframe|<object|<embed/i);
  for (const a of ['statika.js', 'statika-fortotis.js', 'statika-koina.js', 'filtra.js']) {
    const k = ana(`public/${a}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(k, /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|document\.write|createContextualFragment/, a);
  }
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  for (const [, id] of ana('public/statika-fortotis.js').matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.has(id), `λείπει το #${id}`);
  for (const x of ENTOLES_STATIKON) { assert.deepEqual(Object.keys(x), Object.keys(MITROO[0])); assert.ok(EIKONIDIA[x.eikonidio]); }
  assert.doesNotMatch(ana('public/statika-koina.js'), /^import /m, 'ο έλεγχος τρέχει μόνος του, σε σελίδα και script');
});

test('κανόνες: διαβάζουν μόνο τα μέλη του έργου, κανείς client δεν γράφει, κλειστό σχήμα, ίδιο όριο με τον κώδικα', () => {
  const R = JSON.parse(ana('database.rules.json')).rules, X = R.statika.$ergo;
  assert.deepEqual([X['.read'], X['.write'], X.$allo['.validate']], [R.montela.$ergo['.read'], false, false]);
  assert.deepEqual([R.statika['.read'], R.statika['.write']], [undefined, undefined]);
  assert.ok(X.json['.validate'].includes(`length <= ${ORIO_JSON}`));
  const kanonas = v => new RegExp(/matches\(\/(.+)\/\)$/.exec(v)[1]);
  assert.match(new Date().toISOString(), kanonas(X.anevike['.validate']));
  assert.match(sha('x'), kanonas(X.sha['.validate']));
});

test('script: κείμενο αυτούσιο με sha256· --elegxos χωρίς σύνδεση· ανέβασμα = μία εγγραφή, ανάγνωση πίσω, σύγκριση', () => {
  const R = mkdtempSync(join(tmpdir(), 'statika-cli-')), p = (...a) => join(R, ...a);
  try {
    for (const f of ['scripts', 'public', 'bin']) mkdirSync(p(f));
    const json = `${JSON.stringify(fantastiko(), null, 1)}\n`;
    writeFileSync(p('x.json'), json);
    const { eggrafi } = etoimase(p('x.json'), new Date('2030-02-01T10:00:00Z'));
    assert.deepEqual(eggrafi, { sha: sha(json), json, anevike: '2030-02-01T10:00:00.000Z' });
    assert.equal(idia(eggrafi, { ...eggrafi }), true);
    for (const x of [null, {}, { ...eggrafi, json: '' }, { ...eggrafi, z: 1 }]) assert.equal(idia(eggrafi, x), false);
    writeFileSync(p('kako.json'), JSON.stringify(me(r => { M(r, 'T1.Κ94.1').katastasi = 'entaxei'; })));
    assert.throws(() => etoimase(p('kako.json')), /στατικά: T1\.Κ94\.1/);
    assert.throws(() => etoimase(p('leipei.json')), /λείπει το αρχείο/);

    for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) copyFileSync(join(REPO, 'scripts', a), p('scripts', a));
    for (const a of ['arxeia.js', 'statika-koina.js']) copyFileSync(join(REPO, 'public', a), p('public', a));
    cpSync(join(REPO, 'public/v3/kodikos_akinitou.js'), p('public/v3/kodikos_akinitou.js'), { recursive: true });
    writeFileSync(p('config.json'), JSON.stringify({ erga: { dokimi: { fakelos: R, statika: p('x.json') }, kako: { fakelos: R, statika: p('kako.json') }, xoris: { fakelos: R } } }));
    writeFileSync(p('bin/pseytiko.mjs'), `import { appendFileSync, copyFileSync, existsSync, writeFileSync } from 'node:fs';
const [entoli, diadromi, arxeio] = process.argv.slice(2), D = process.env.PSEYTIKO + '/';
appendFileSync(D + 'kliseis.txt', entoli + ' ' + diadromi + '\\n');
if (entoli === 'database:set') copyFileSync(arxeio, D + 'vasi.json');
if (entoli === 'database:get') { const o = process.argv[process.argv.indexOf('--output') + 1]; if (existsSync(D + 'allagmeni')) writeFileSync(o, '{}'); else copyFileSync(D + 'vasi.json', o); }
`);
    writeFileSync(p('bin/firebase.cmd'), `@"${process.execPath}" "%~dp0pseytiko.mjs" %*\r\n`);
    writeFileSync(p('bin/firebase'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/pseytiko.mjs" "$@"\n`);
    chmodSync(p('bin/firebase'), 0o755);
    const PATH = Object.keys(process.env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH';
    const trexe = (...o) => spawnSync(process.execPath, [p('scripts/statika.mjs'), ...o],
      { cwd: R, encoding: 'utf8', timeout: 60_000, env: { ...process.env, PAGONIS_CONFIG: undefined, [PATH]: p('bin') + delimiter + process.env[PATH], PSEYTIKO: R } });

    let r = trexe('dokimi', '--elegxos');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /13 μέλη · Προμελέτη[\s\S]*Κτίριο T1, λύση L1: 3 κόκκινα[\s\S]*Δεν ανέβηκε τίποτα/);
    assert.equal(trexe('kako').status, 1);
    assert.equal(existsSync(p('kliseis.txt')), false, 'ούτε ο έλεγχος ούτε το λάθος αρχείο αγγίζουν τη βάση');
    r = trexe('dokimi');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(readFileSync(p('kliseis.txt'), 'utf8'), 'database:set /statika/dokimi\ndatabase:get /statika/dokimi\n');
    assert.equal(JSON.parse(readFileSync(p('vasi.json'), 'utf8')).json, json);
    writeFileSync(p('allagmeni'), '');
    assert.match(trexe('dokimi').stderr, /Η βάση ΔΙΑΦΕΡΕΙ/);
    assert.match(trexe('xoris').stderr, /δεν έχει "statika"/);
    assert.match(trexe('dokimi', '--allo').stderr, /Άγνωστη επιλογή/);
  } finally { rmSync(R, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
});
