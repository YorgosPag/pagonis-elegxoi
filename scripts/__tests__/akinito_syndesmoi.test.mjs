// Σύνδεσμος ιδιοκτησίας προς το 3D: από τους πίνακες των «Ποσοστών» στο δικό της 3D ή μέσα στο κτίριο. Χωρίς browser και χωρίς WebGL·
// οι αληθινές σελίδες ελέγχονται στα selida_xiliosta.test.mjs και selida_stoxos3d.test.mjs. Φανταστικά δεδομένα.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { KEIMENA, diavaseDiathesima, epilogesAkinitou, idioktisies, komatiaKodikon } from '../../public/akinito-syndesmoi.js';
import { MINIMATA_AKINITOU, deixeAkinito, diavaseSyndesmoAkinitou, ftiaxeSyndesmoAkinitou, stoixeiaAkinitou } from '../../public/v3/syndesmos_akinitou.js';
import { glb } from './selida_pseytika.mjs';

const xoros = (kod, bb, alla = {}) => ({ n: kod, kod, ifc: 'IfcSpace.INTERNAL', bb, ...alla }), S = (n, bb, ly = 'ΤΟΙΧΟΙ') => ({ n, bb, ly });
// Μεζονέτα Μ-1 σε δύο ορόφους με ημιυπαίθριο στη ζώνη της, αποθήκη με δικό της χώρο, διπλανό Μ-2, και ανοιχτή θέση χωρίς στοιχεία.
const OROFOI = [
  { id: '-1', feats: [S('τοίχος αποθήκης', [0, -3, 0, 0.2, 0, 2])], xoroi: [xoros('Μ-1 ΑΠ-1', [0.2, -3, 0, 2, 0, 2]), xoros('Θ-1', [20, -3, 0, 22, 0, 5])] },
  { id: '0', feats: [S('τοίχος', [0, 0, 0, 0.2, 3, 4]), S('τοίχος διπλανού', [9, 0, 0, 9.2, 3, 4]), S('σωλήνας', [1, 1, 1, 2, 1.1, 2], 'ΚΛΕΙΣΤΟ')], xoroi: [xoros('Μ-1', [0.2, 0, 0, 4, 3, 4], { zoni: 'Μ-1' }), xoros('Μ-2', [6, 0, 0, 9, 3, 4])] },
  { id: '1', feats: [xoros('Μ-1', [0.2, 3, 0, 4, 6, 4]), S('κάγκελο', [1, 3, 5, 3, 4, 5.1])], xoroi: [xoros('Μ-1 ΗΜ-1', [0.2, 3, 4, 4, 6, 6], { zoni: 'Μ-1' })] },
];
const onomata = l => l.map(({ orofos, id }) => OROFOI.find(o => o.id === orofos).feats[id].n);

test('σύνδεσμος: πηγαίνει και ξαναδιαβάζεται, και με κενό στον κωδικό· άκυρος κωδικός δεν γίνεται σύνδεσμος', () => {
  const u = new URL(ftiaxeSyndesmoAkinitou('dokimi', ' Μ-1 ΑΠ-1 '), 'https://paradeigma.example');
  assert.deepEqual([u.pathname, u.search, diavaseSyndesmoAkinitou(u.hash)], ['/', '?ergo=dokimi&provoli=3d', 'Μ-1 ΑΠ-1']);
  for (const k of [null, undefined, '', '  ', 'x'.repeat(61), 'Μ\n1']) assert.equal(ftiaxeSyndesmoAkinitou('dokimi', k), null);
  for (const h of [null, undefined, '', '#stoixeio=x']) assert.equal(diavaseSyndesmoAkinitou(h), null);
  assert.equal(diavaseSyndesmoAkinitou('#akinito='), '');
});

test('στοιχεία: όλα τα επίπεδα της μεζονέτας με τον ημιυπαίθριό της, όχι ο διπλανός, όχι η αποθήκη, όχι ό,τι είναι κλειστό', () => {
  const m = stoixeiaAkinitou(OROFOI, 'Μ-1', (orofos, ly) => ly !== 'ΚΛΕΙΣΤΟ');
  assert.deepEqual(onomata(m.stoixeia), ['τοίχος', 'κάγκελο']);
  assert.deepEqual(m.kouti, [0.2, 0, 0, 4, 6, 6]);
  assert.deepEqual(m.kadro, [0, 0, 0, 4, 6, 6], 'το κάδρο χωρά και τον τοίχο στο όριο, όχι μόνο τον χώρο');
  assert.deepEqual(onomata(stoixeiaAkinitou(OROFOI, 'Μ-1 ΑΠ-1').stoixeia), ['τοίχος αποθήκης']);
  assert.deepEqual(stoixeiaAkinitou(OROFOI, 'Θ-1'), { stoixeia: [], kouti: [20, -3, 0, 22, 0, 5], kadro: [20, -3, 0, 22, 0, 5] });
  assert.deepEqual(stoixeiaAkinitou(OROFOI, 'Μ-9'), { stoixeia: [], kouti: null, kadro: null });
});

test('κάδρο: χωρά τον εξώστη· επένδυση που συνεχίζει στους διπλανούς δεν απομακρύνει την κάμερα πέρα από το περιθώριο', () => {
  const orofoi = [{ id: '0', feats: [S('εξώστης', [0, -0.2, -1.5, 4, 0, 1]), S('επένδυση', [-1, 0, 3.9, 20, 3, 4.1])], xoroi: [xoros('Μ-1', [0, 0, 0, 4, 3, 4])] }];
  const vres = p => stoixeiaAkinitou(orofoi, 'Μ-1', undefined, p);
  assert.equal(vres(2).stoixeia.length, 1, 'η επένδυση έχει το κέντρο της έξω');
  orofoi[0].feats[1].bb = [-8, 0, 3.9, 12, 3, 4.1];
  assert.equal(vres(2).stoixeia.length, 2);
  assert.deepEqual(vres(2).kadro, [-2, -0.2, -1.5, 6, 3, 4.1]);
  assert.deepEqual(vres(0).kadro, vres(0).kouti);
});

function viewer({ energo = true, sfalma = false } = {}) {
  const k = [], akroates = {};
  return { k, akroates, v3: {
    on(t, f) { akroates[t] = f; return () => { delete akroates[t]; }; },
    async orofos(id, l) { k.push(['orofos', id, l]); if (sfalma) akroates.sfalma?.(); },
    minima: m => k.push(['minima', m]), euretirio: { orofoi: OROFOI.map(({ id }) => ({ id })) }, stoixeia: id => OROFOI.find(o => o.id === id).feats,
    xoroi: { energo, async fortose() { k.push(['xoroi']); return true; }, featsOrofou: id => OROFOI.find(o => o.id === id).xoroi },
    oratotita: { komvos: ({ ly }) => (ly === 'ΚΛΕΙΣΤΟ' ? 'false' : 'true'), monoAuto: l => k.push(['mono', onomata(l)]) },
    epilogi: { katharise: () => k.push(['katharise']) }, stoxos: { deixeKouti: (b, o) => k.push(['stoxos', b, o]) },
  } };
}

test('viewer: όλο το κτίριο, απομόνωση χωρίς επιλογή (δεν βάφεται), κάμερα πάνω της, επιστροφή με το «Δείξε όλα»', async () => {
  const { v3, k, akroates } = viewer(), provoli = [];
  assert.equal(await deixeAkinito(v3, '#akinito=Μ-1', { prosorini: t => provoli.push(t) }), true);
  assert.deepEqual(k, [['orofos', null, 'all'], ['orofos', null, 'all'], ['xoroi'], ['katharise'], ['mono', ['τοίχος', 'κάγκελο']], ['stoxos', [0, 0, 0, 4, 6, 6], { simadi: false }]]);
  akroates.oratotita({ mono: {} });
  assert.deepEqual(provoli, ['xray']);
  akroates.oratotita({ mono: null });
  assert.deepEqual(provoli, ['xray', null]);
  const thesi = viewer();
  await deixeAkinito(thesi.v3, ftiaxeSyndesmoAkinitou('dokimi', 'Θ-1').split('/?')[1].replace(/^[^#]*/, ''));
  assert.deepEqual(thesi.k.at(-1), ['stoxos', [20, -3, 0, 22, 0, 5], { simadi: true }], 'χωρίς δικά της στοιχεία: το περίγραμμα του χώρου');
});

test('viewer: ό,τι δεν βρίσκεται γράφεται· άλλο hash δεν το αγγίζει', async () => {
  const a = viewer();
  assert.equal(await deixeAkinito(a.v3, '#akinito=Μ-9'), false);
  assert.deepEqual(a.k.at(-1), ['minima', MINIMATA_AKINITOU.kanena('Μ-9')]);
  const b = viewer({ sfalma: true });
  await deixeAkinito(b.v3, '#akinito=Μ-9');
  assert.deepEqual(b.k.at(-1), ['minima', MINIMATA_AKINITOU.sfalma], 'όροφος που δεν κατέβηκε δεν λέγεται «δεν έχει χώρο»');
  const c = viewer();
  assert.equal(await deixeAkinito(c.v3, '#stoixeio=x'), null);
  assert.deepEqual(c.k, []);
  const d = viewer();
  await deixeAkinito(d.v3, '#akinito=Μ-1', { zei: () => false });
  assert.equal(d.k.some(x => x[0] === 'mono'), false);
});

test('κωδικοί μέσα στα κελιά: ολόκληροι, ο μακρύτερος πρώτα, και πολλοί στο ίδιο κελί', () => {
  const k = komatiaKodikon(['Μ-1', 'Μ-1 ΑΠ-1', 'Μ-1.01']);
  assert.deepEqual(k('Μ-1'), [['Μ-1', 'Μ-1']]);
  assert.deepEqual(k('Μ-1 ΑΠ-1 (6,4 τ.μ.), Μ-1.01'), [['Μ-1 ΑΠ-1', 'Μ-1 ΑΠ-1'], [' (6,4 τ.μ.), ', null], ['Μ-1.01', 'Μ-1.01']]);
  assert.deepEqual(k('δεμένη με Μ-1.'), [['δεμένη με ', null], ['Μ-1', 'Μ-1'], ['.', null]]);
  for (const x of ['Μ-10', 'ΑΜ-1', 'Μ-1.0', 'Μ-1-02', '—']) assert.deepEqual(k(x), [[x, null]], x);
  assert.deepEqual(komatiaKodikon([])('Μ-1'), [['Μ-1', null]]);
});

test('είδος κάθε κωδικού, από τα δύο αποτελέσματα μαζί', () => {
  const m = idioktisies({ katoikies: [{ kodikos: 'Μ-1' }], apothikes: [{ kodikos: 'ΑΠ-1' }], theseis: [{ kodikos: 'Θ-1' }] },
    { grammes: [{ kodikos: 'Μ-2', enimerosi: { apothikes: [{ kodikos: 'ΑΠ-2' }], theseis: ['Θ-2'] } }] });
  assert.deepEqual([...m], [['Μ-1', 'katoikia'], ['Μ-2', 'katoikia'], ['ΑΠ-1', 'apothiki'], ['ΑΠ-2', 'apothiki'], ['Θ-1', 'thesi'], ['Θ-2', 'thesi']]);
  assert.equal(idioktisies(null, null).size, 0);
});

test('επιλογές: διαμέρισμα δύο, αποθήκη και θέση μία· ό,τι δεν υπάρχει λέει γιατί', () => {
  const d = { montelo: true, xoroi: [xoros('Μ-1', []), xoros('ΑΠ-1', [])] }, l = (k, e, x = d) => epilogesAkinitou('dokimi', k, e, x).map(o => [o.keimeno, o.logos]);
  assert.deepEqual(l('Μ-1', 'katoikia'), [[KEIMENA.diko, null], [KEIMENA.ktirio, null]]);
  assert.deepEqual(l('Μ-2', 'katoikia'), [[KEIMENA.diko, KEIMENA.xorisXoro], [KEIMENA.ktirio, KEIMENA.xorisXoro]]);
  assert.deepEqual([l('ΑΠ-1', 'apothiki'), l('Θ-1', 'thesi')], [[[KEIMENA.ktirio, null]], [[KEIMENA.ktirio, KEIMENA.xorisXoro]]]);
  assert.deepEqual(l('Μ-1', 'katoikia', null).map(x => x[1]), [KEIMENA.elegxos, KEIMENA.elegxos]);
  assert.deepEqual(l('Μ-1', 'katoikia', { montelo: false, xoroi: [] }).map(x => x[1]), [KEIMENA.xorisMontelo, KEIMENA.xorisMontelo]);
  assert.deepEqual(l('Μ-9', 'katoikia', { montelo: true, xoroi: null }).map(x => x[1]), [null, null], 'δεν διαβάστηκε: δεν λέμε ότι δεν υπάρχει');
  assert.deepEqual(epilogesAkinitou('dokimi', 'Μ-1', 'katoikia', d).map(o => decodeURIComponent(o.href)), ['/meleti.html?ergo=dokimi&akinito=Μ-1&kartela=v3', '/?ergo=dokimi&provoli=3d#akinito=Μ-1']);
});

test('τι υπάρχει: από τους χώρους του μοντέλου και μόνο· ό,τι δεν διαβάστηκε σωστά δεν λέγεται «δεν υπάρχει»', async t => {
  t.mock.method(console, 'warn', () => {});
  const b = glb([{ n: 'x', kod: 'Μ-1', ifc: 'IfcSpace', y: 0, bb: [0, 0, 0, 1, 1, 1] }]), sha = createHash('sha256').update(b).digest('hex'), zitithikan = [];
  const diavase = v => diavaseDiathesima({ db: null, ergo: 'e', ref: (_, p) => p, get: async p => { zitithikan.push(p); if (v[p] instanceof Error) throw v[p]; return { exists: () => p in v, val: () => v[p] }; } });
  const xoroi = s => ({ 'montela/e/xoroi': JSON.stringify({ sha: s, b64: b.toString('base64') }) });
  const d = await diavase(xoroi(sha));
  assert.deepEqual([d.montelo, d.xoroi.map(f => f.kod), zitithikan], [true, ['Μ-1'], ['montela/e/xartis', 'montela/e/xoroi']]);
  assert.equal((await diavase(xoroi('a'.repeat(64)))).xoroi, null, 'αλλοιωμένοι χώροι');
  assert.deepEqual(await diavase({ 'montela/e/xoroi': new Error('δίκτυο') }), { montelo: true, xoroi: null });
  assert.deepEqual(await diavase({}), { montelo: false, xoroi: [] });
});
