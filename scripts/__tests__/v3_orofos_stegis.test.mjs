// 3D-ΟΡΟΦ-05: η στέγη έχει άλλο όνομα στην κάτοψη (αριθμός) και άλλο στο ευρετήριο 3D («st», με κενές στάθμες).
// Τρέχει ο ίδιος ο κώδικας του public/index.html με το αληθινό syndesi_opseon.js, χωρίς browser, με φανταστικά έργα.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const SO = await import('../../public/v3/syndesi_opseon.js');
const S = await import('../../public/v3/synodeutika.js');
const { orofoiOratoi } = await import('../../public/v3/logiki.js');
const { tomes } = await import('../../public/v3/tomes.js');
const { karfitsesApoThemata, ypsosOrofouApoFlo } = await import('../../public/v3/karfitses.js');

const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
/** Το κομμάτι της σελίδας από το `apo` ως πριν από το `os` (το `apo` υπάρχει ακριβώς μία φορά). */
function kommati(apo, os) {
  assert.equal(SELIDA.split(apo).length, 2, `μία φορά στη σελίδα: ${apo}`);
  const a = SELIDA.indexOf(apo), t = SELIDA.indexOf(os, a + apo.length);
  assert.ok(t > a, `τέλος κομματιού: ${os}`);
  return SELIDA.slice(a, t);
}

const ONOMATA = { '-1': 'Υπόγειο', 0: 'Ισόγειο', st: 'Στέγη', ed: 'Έδαφος' };
/** Η σελίδα με κάτοψη `katopsi` και ευρετήριο `d3`· ο πυρήνας δέχεται μόνο ορόφους που έχει, όπως ο αληθινός (valeOrofo). */
function selida(katopsi, d3, f0 = katopsi[0]) {
  const x = { d3: [], epil: [] };
  const api = new Function('x', 'M', 'katopsi', 'd3', 'f0', 'ONOMATA', `
    const E = {orofoi: katopsi.map(f => ({f, name: 'Κ' + f}))}, st = {f: f0}, IDX = {orofoi: d3.map(id => ({id, onoma: ONOMATA[id] || id + 'ος'}))};
    const ORDER = IDX.orofoi.map(o => String(o.id)), flo = id => IDX.orofoi.find(o => String(o.id) === String(id));
    const titlos3d = {mikro: '', get textContent() { return this.k; }, set textContent(t) { this.k = t; this.mikro = ''; }, append(e) { this.mikro = e.textContent; }}, $ = () => titlos3d;
    const document = {createElement: () => ({textContent: ''})};
    const keno = () => {}, save = keno, overview = keno, fit = keno, pressAll = keno, pes = keno, mesaEnimerosi = keno, sioph = f => f();
    let trexon = ORDER[0];
    const v3 = {get trexonOrofos() { return trexon; }, orofos(id) { x.d3.push(id); if (id != null && ORDER.includes(String(id))) trexon = String(id); }, on: (g, f) => { x[g] = f; },
      opsi: {anoixe: async o => { trexon = o.orofos; return {ok: true}; }}, stoixeia: id => [{bb: [0, 0, -2, 2, 1, 0], orofos: id}],
      epilogi: {apoKatopsi: (a, b, f) => { x.epil.push(f); return {orofos: f, id: 0}; }, stinKatopsi: (a, b, f) => ({orofos: f, id: 0}), vres: () => [{orofos: ORDER.at(-1), id: 0}], estiasi: keno, polla: keno}, perasma: {fotise: keno}, kamera: {estiasi: keno}, eswteriko: {FL: new Map()}};
    const K2 = {syndese3d: e => { x.E3 = e; }, kentro: b => ({x: 1, y: 1}), karfitses: keno}, SO = M.syndesiOpseon, select = keno, perioxesKatopsis = () => [], G = {querySelectorAll: () => []};
    ${kommati('const ANT = ', 'const probe')}
    ${kommati('const titlos = () => {   // ο όροφος', 'const orofos = ')}
    ${kommati('const orofos = () => { const r', '// 3D-OROF-01')}
    ${kommati("v3.on('fantasma', ", '// leitourgia')}
    const draw = () => { orofos(); };
    ${kommati('async function anoixeOpsi(', 'function apothikeyse')}
    ${kommati('K2.syndese3d({', "v3.on('orofoi', () => K2")}
    ${kommati('function katopsiApo3d(', "v3.on('epilogi'")}
    return {st, fid, anoixeOpsi, katopsiApo3d, koumpi: f => { st.f = f; draw(); }, titlos: () => [titlos3d.textContent, titlos3d.mikro], trexon: () => trexon};`)(x, { syndesiOpseon: SO }, katopsi, d3, f0, ONOMATA);
  return { ...api, x };
}
const MIKRO = [[-1, 0, 1, 2], ['-1', 'ed', '0', '1', 'st']], PSILO = [[-1, 0, 1, 2, 3, 4, 5], ['-1', '0', '1', '2', '3', '4', 'st']];

test('3D-ΟΡΟΦ-05 κουμπί στέγης: το 3D πάει στη στέγη και ο τίτλος το λέει, σε έργα με άλλο ύψος', () => {
  for (const [k, d] of [MIKRO, PSILO]) {
    const s = selida(k, d);
    s.koumpi(k.at(-1));
    assert.equal(s.trexon(), 'st');
    assert.deepEqual(s.titlos(), ['Στέγη', '']);
    s.koumpi(0);
    assert.deepEqual([s.trexon(), ...s.titlos()], ['0', 'Ισόγειο', '']);
  }
});

test('3D-ΟΡΟΦ-05 από το 3D στην κάτοψη: κλικ στον αχνό όροφο, στοιχείο της στέγης, αποθηκευμένη όψη, θέμα', async () => {
  for (const [k, d] of [MIKRO, PSILO]) {
    const stegi = k.at(-1);
    let s = selida(k, d);
    s.x.fantasma({ orofos: 'st' });
    assert.equal(s.st.f, stegi, 'αχνός όροφος');
    s = selida(k, d);
    s.katopsiApo3d({ orofos: 'st', id: 0 });
    assert.equal(s.st.f, stegi, 'στοιχείο της στέγης');
    s = selida(k, d);
    await s.anoixeOpsi({ orofos: 'st' });
    assert.deepEqual([s.st.f, ...s.titlos()], [stegi, 'Στέγη', ''], 'αποθηκευμένη όψη');
    assert.equal(s.x.E3.thesiStoixeion({ thema: { stoixeia: ['G'] } }).orofos, String(stegi), 'θέση θέματος στην κάτοψη');
    assert.equal(s.x.E3.apoKatopsi(1, 1, String(stegi)).orofos, 'st', 'κλικ στην κάτοψη της στέγης');
    assert.equal(s.x.E3.stinKatopsi(1, 1, String(stegi)).orofos, 'st', 'πέρασμα στην κάτοψη της στέγης');
    assert.equal(s.x.E3.orofos3d(stegi), 'st');
  }
});

test('3D-ΟΡΟΦ-05 όροφος χωρίς ταίρι: η σελίδα το λέει, το 3D μένει όπου ήταν, και δεν πιάνει στοιχεία άλλου ορόφου', () => {
  const s = selida([-1, 0, 1, 2], ['-1', '0', '1'], 1);
  s.koumpi(1);
  s.koumpi(2);
  assert.equal(s.trexon(), '1', 'όχι στο υπόγειο');
  assert.equal(s.titlos()[0], '1ος');
  assert.match(s.titlos()[1], /«Κ2» δεν υπάρχει στο 3D/);
  assert.deepEqual([s.x.E3.apoKatopsi(1, 1, '2'), s.x.E3.stinKatopsi(1, 1, '2')], [null, null]);
  assert.deepEqual(s.x.epil, [], 'καμία επιλογή στο 3D');
  s.koumpi(0);
  assert.deepEqual(s.titlos(), ['Ισόγειο', '']);
});

test('3D-ΟΡΟΦ-05 όροφος του 3D χωρίς κάτοψη: η κάτοψη μένει, ο τίτλος λέει και τα δύο', async () => {
  const s = selida([0, 1], ['0', '1', 'st']);
  await s.anoixeOpsi({ orofos: 'st' });
  assert.equal(s.st.f, 0);
  assert.equal(s.titlos()[0], 'Στέγη');
  assert.match(s.titlos()[1], /δεν έχει κάτοψη.*«Κ0»/);
});

test('3D-ΟΡΟΦ-05 ο αριθμός της στέγης και το id της δεν γράφονται στη σελίδα· καμία δεύτερη αντιστοίχιση ορόφων', () => {
  const neo = SELIDA.slice(SELIDA.indexOf('function engineV3('), SELIDA.indexOf('// TO PALIO 3D (elegxoi3d_three'));
  assert.ok(neo.length > 1000);
  assert.ok(!/ORDER\.includes|ORDER\[0\]|orofosKatopsis/.test(neo));
  assert.ok(!/['"]st['"]/.test(neo));
});

// --- στάθμες, τομή, πακέτα: ο όροφος «st» έχει stathmes: {}
const SEIRA = ['0', 'ed', '1', 'st', 'hm', 'ka'];
const SYN = S.egkyraSynoda([{ paketo: 'ed', me: ['0'] }, { paketo: 'hm', me: ['st'], epipeda: ['ΗΜ_ΔΟΚΙΜΗ'] }, { paketo: 'ka', me: ['st'] }], SEIRA);

test('3D-ΟΡΟΦ-05 στέγη με «Μόνο», «Ως εδώ», «Όλο»: ανοίγουν μαζί τα πακέτα που τη συνοδεύουν, το οκνό όταν ζητηθεί', () => {
  const oratoi = (l, anoixto) => S.meSynoda(S.xorisOkna(orofoiOratoi(SEIRA, 'st', l), SYN), SYN, SEIRA, () => anoixto);
  assert.deepEqual([oratoi('one', false), oratoi('one', true)], [['st', 'ka'], ['st', 'hm', 'ka']]);
  assert.deepEqual([oratoi('upto', false), oratoi('upto', true)], [['0', 'ed', '1', 'st', 'ka'], SEIRA]);
  assert.deepEqual([oratoi('all', false), oratoi('all', true)], [['0', 'ed', '1', 'st', 'ka'], SEIRA]);
});

/** Οι τομές του 3D πάνω σε δύο ορόφους: ο «1» με στάθμη τομής, η «st» με κενές στάθμες. */
function neaTomi(arxikos = '1') {
  const OROFOI = [{ id: '1', stathmes: { L: 0, tomi: 1 }, bbox: [0, 0, -9, 9, 3, 0] }, { id: 'st', stathmes: {}, bbox: [0, 3, -9, 9, 7.5, 0] }];
  const ctx = {
    THREE, canvas: Object.assign(new EventTarget(), { style: {}, ownerDocument: { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) } }),
    camera: new THREE.OrthographicCamera(), scene: new THREE.Scene(), renderer: { clippingPlanes: [] }, signal: new AbortController().signal, ev: { emit() {} },
    SEIRA: ['1', 'st'], flo: id => OROFOI.find(o => o.id === String(id)), FL: new Map(), orofos: arxikos, leitourgia: 'all', metaSxediasi: [], anaFortosi: [],
    zitaSxediasi() {}, gemisma: { kommena() {} }, xromata: () => ({}),
    oria: (ids = ['1', 'st']) => ids.reduce((b, id) => { const o = OROFOI.find(z => z.id === id).bbox; return b.union(new THREE.Box3(new THREE.Vector3(...o.slice(0, 3)), new THREE.Vector3(...o.slice(3)))); }, new THREE.Box3()),
  };
  ctx.tomes = tomes(ctx);
  return { OROFOI, ctx, tomi: ctx.tomes.api, se: id => { ctx.orofos = id; ctx.tomes.efarmogi(); }, kobei: () => ctx.renderer.clippingPlanes.map(p => p.constant) };
}

test('3D-ΟΡΟΦ-05 οριζόντια τομή στη στέγη (κενές στάθμες): διαθέσιμη, δεν κόβει ώσπου να ζητηθεί· το κλικ κόβει στο +1,00', () => {
  const { tomi, se, kobei } = neaTomi();
  se('st');
  let t = tomi.katastasi();
  assert.deepEqual([t.orizontiaDiathesimi, t.ypsos.arxiki, kobei()], [true, true, []], 'όλη η στέγη φαίνεται');
  assert.equal(tomi.orizontia(), true);
  t = tomi.katastasi();
  assert.deepEqual([t.ypsos.sxetiko, t.ypsos.apolyto, t.ypsos.min, t.ypsos.max, t.ypsos.arxiki, kobei()], [1, 4, 0, 4.5, false, [4]]);
  assert.equal(tomi.orizontia(), false); assert.deepEqual(kobei(), [], 'δεύτερο κλικ: σβήνει');
  assert.equal(tomi.orizontia(), true); assert.deepEqual(kobei(), [4], 'τρίτο κλικ: κόβει ξανά');
  se('1'); assert.deepEqual(kobei(), [1], 'ο όροφος με δική του στάθμη κόβει όπως πριν');
});

test('3D-ΟΡΟΦ-05 και το ύψος, το slider και η αποθηκευμένη όψη είναι ζήτηση· ύψος που δόθηκε σε άλλον όροφο δεν κόβει τη στέγη', () => {
  let x = neaTomi(); x.se('st');
  assert.equal(x.tomi.ypsos(2).ok, true); assert.deepEqual(x.kobei(), [5]);
  x = neaTomi(); x.se('st'); x.tomi.syreYpsos(0.5); assert.deepEqual(x.kobei(), [5.25]);
  x = neaTomi(); x.tomi.ypsos(1.5); assert.deepEqual(x.kobei(), [1.5]);
  x.se('st'); assert.deepEqual(x.kobei(), []);
  x.se('1'); assert.deepEqual(x.kobei(), [1.5], 'στον όροφό του το ύψος μένει');
  x = neaTomi(); x.ctx.orofos = 'st'; x.tomi.orise({ orizontia: true, ypsos: 2 }); assert.deepEqual(x.kobei(), [5], 'όψη με τομή στη στέγη');
  x = neaTomi(); x.ctx.orofos = 'st'; x.tomi.orise({ orizontia: true, ypsos: null }); assert.deepEqual(x.kobei(), [], 'παλιά όψη, από τότε που η στέγη δεν κοβόταν');
  x = neaTomi('st'); x.se('st'); assert.deepEqual(x.kobei(), [], 'άνοιγμα κατευθείαν στη στέγη');
  x.tomi.orizontia(); assert.deepEqual(x.kobei(), [4]);
});

test('3D-ΟΡΟΦ-05 όροφος χωρίς στάθμες ΚΑΙ χωρίς όρια: δεν ξέρουμε ύψος, καμία τομή (όπως πριν)', () => {
  const { OROFOI, ctx, tomi, se, kobei } = neaTomi();
  delete OROFOI[1].bbox; ctx.oria = () => new THREE.Box3(); se('st');
  assert.deepEqual([tomi.katastasi().orizontiaDiathesimi, tomi.ypsos(1).ok, kobei()], [false, false, []]);
});

test('3D-ΟΡΟΦ-05 σελίδα ανοιχτή πριν από το ανέβασμα: το νέο 3D δεν ζητά τίποτα καινούργιο από το logiki.js, που εκείνη το έχει ήδη', async () => {
  assert.ok(!('ypsosOrofouApoFlo' in await import('../../public/v3/logiki.js')));
  for (const f of ['tomes', 'karfitses']) assert.match(readFileSync(new URL(`../../public/v3/${f}.js`, import.meta.url), 'utf8'), /import \{[^}]*ypsosOrofouApoFlo[^}]*\} from '\.\/ypsos_orofou\.js'/);
});

test('3D-ΟΡΟΦ-05 θέμα καρφωμένο στην κάτοψη της στέγης: η καρφίτσα του φαίνεται στο 3D, στη στέγη', () => {
  const ant = SO.antistoixiaOrofon([0, 1, 2], ['0', '1', 'st']);
  const flo = { st: { stathmes: {}, bbox: [0, 6, -9, 9, 8, 0] }, 1: { stathmes: { tomi: 4 } } };
  const thema = orofos => ({ thema: { guid: `g${orofos}`, titlos: 'Δοκιμή', katastasi: 'Ανοιχτό', stoixeia: [] }, katopsi: { x: 1, y: 2, orofos } });
  const k = karfitsesApoThemata([thema('2'), thema('1'), thema('9')], () => [], () => null, { orofoi: ['0', '1', 'st'], ypsosOrofou: id => ypsosOrofouApoFlo(flo[id]), orofos3d: ant.se3d });
  assert.deepEqual(k.map(p => [p.guid, p.thesi, p.orofoi]), [['g2', [1, 7, -2], ['st']], ['g1', [1, 4, -2], ['1']]]);
});
