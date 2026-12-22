// ΚΑΤ-ΜΟΝΤΕΛΟ-01 (#274): αναγνώστης DXF, μετατροπέας κάτοψης μοντέλου, προαιρετικά αρχεία δεδομένων.
// ΜΟΝΟ συνθετικά δεδομένα (κανένα πραγματικό DXF / IFC στο repository).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { zevgi, dxfSeKatopsi, bulge, toxo } from '../dxf_katopsi.mjs';
import {
  trexousaAnatheorisi, dialexeFakelo, orofosSelidas, apotypomaPigis, xtiseKatopsi, seJs, diavaseJs, elegxeRythmisi, trexe, ARXEIO_EXODOU,
} from '../katopsi_montelou.mjs';
import { meProairetika, antistoixia } from '../../public/arxeia.js';

const konta = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const dxfApo = (ontotites, monades = 6) => [
  '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', String(monades), '0', 'ENDSEC',
  '0', 'SECTION', '2', 'ENTITIES', ...ontotites.flat(), '0', 'ENDSEC', '0', 'EOF', '',
].join('\r\n');
const LINE = (l, x1, y1, x2, y2) => ['0', 'LINE', '8', l, '10', x1, '20', y1, '11', x2, '21', y2].map(String);

test('zevgi: ζεύγη κωδικός/τιμή, μη ακέραιος κωδικός = σφάλμα', () => {
  assert.deepEqual(zevgi('0\nLINE\n8\nA\n'), [[0, 'LINE'], [8, 'A']]);
  assert.throws(() => zevgi('x\nLINE\n'), /κωδικός/);
});

test('dxfSeKatopsi: LINE, LWPOLYLINE κλειστή, TEXT, HATCH αγνοείται, άγνωστη μετριέται', () => {
  const t = dxfApo([
    LINE('A-WALL', 0, 0, 2, 0),
    ['0', 'LWPOLYLINE', '8', 'A-AREA', '90', '3', '70', '1', '10', '0', '20', '0', '10', '1', '20', '0', '10', '1', '20', '1'],
    ['0', 'TEXT', '8', 'A-AREA-IDEN', '10', '0.5', '20', '0.5', '40', '0.2', '1', 'ΣΑΛΟΝΙ', '50', '0'],
    ['0', 'HATCH', '8', 'A-WALL-PATT'],
    ['0', 'SPLINE', '8', 'X'],
  ]);
  const k = dxfSeKatopsi(t);
  assert.deepEqual(k.grammes['A-WALL'], [[0, 0, 2, 0]]);
  assert.deepEqual(k.grammes['A-AREA'], [[0, 0, 1, 0, 1, 1, 0, 0]], 'κλειστή = επιστροφή στην αρχή');
  assert.deepEqual(k.keimena['A-AREA-IDEN'], [[0.5, 0.5, 0.2, 'ΣΑΛΟΝΙ', 0]]);
  assert.equal(k.grammes['A-WALL-PATT'], undefined);
  assert.deepEqual(k.agnosta, { SPLINE: 1 });
});

test('dxfSeKatopsi: μονάδες ($INSUNITS 4 = mm → μ.) και άγνωστες μονάδες = σφάλμα', () => {
  assert.deepEqual(dxfSeKatopsi(dxfApo([LINE('L', 1000, 0, 2500, 0)], 4)).grammes.L, [[1, 0, 2.5, 0]]);
  assert.throws(() => dxfSeKatopsi(dxfApo([LINE('L', 0, 0, 1, 0)], 99)), /μονάδες/);
});

test('bulge: ημικύκλιο (b = 1) από (0,0) ως (2,0) περνά από το (1,−1) και τελειώνει ακριβώς στο άκρο', () => {
  const p = bulge(0, 0, 2, 0, 1);
  konta(p.at(-2), 2); konta(p.at(-1), 0);
  for (let i = 0; i < p.length; i += 2) konta(Math.hypot(p[i] - 1, p[i + 1]), 1);
  assert.ok(p.some((v, i) => i % 2 === 1 && v < -0.99), 'b > 0 = αριστερόστροφα: το τόξο πάει κάτω από τη χορδή');
});

test('toxo: κύκλος κλείνει στο ίδιο σημείο, ακτίνα σταθερή', () => {
  const p = toxo(1, 1, 2, 0, 360);
  konta(p[0], 3); konta(p[1], 1); konta(p.at(-2), 3); konta(p.at(-1), 1);
  for (let i = 0; i < p.length; i += 2) konta(Math.hypot(p[i] - 1, p[i + 1] - 1), 2);
});

test('trexousaAnatheorisi: ακριβώς μία εγγραφή, έγκυρη αναθεώρηση', () => {
  const M = { MONTELA: [{ kodikos: 'K', anatheorisi: 'P07', imerominia: '21/12/2026', md5: 'ab', arxeio: 'x.ifc' }] };
  assert.equal(trexousaAnatheorisi(M, 'K').anatheorisi, 'P07');
  assert.throws(() => trexousaAnatheorisi(M, 'Z'), /0 εγγραφές/);
  assert.throws(() => trexousaAnatheorisi({ MONTELA: [M.MONTELA[0], M.MONTELA[0]] }, 'K'), /2 εγγραφές/);
  assert.throws(() => trexousaAnatheorisi({ MONTELA: [{ kodikos: 'K', anatheorisi: '7' }] }, 'K'), /αναθεώρηση/);
});

test('dialexeFakelo: μόνο το ακριβές όνομα της αναθεώρησης, ο πιο πρόσφατος', () => {
  const y = [
    { path: 'a/katopseis_P06', onoma: 'katopseis_P06', mtimeMs: 9 },
    { path: 'a/katopseis_P07', onoma: 'katopseis_P07', mtimeMs: 1 },
    { path: 'b/katopseis_P07', onoma: 'katopseis_P07', mtimeMs: 5 },
    { path: 'c/katopseis_P070', onoma: 'katopseis_P070', mtimeMs: 99 },
  ];
  assert.equal(dialexeFakelo(y, 'P07').path, 'b/katopseis_P07');
  assert.equal(dialexeFakelo(y, 'P08'), null);
});

test('orofosSelidas: αριθμός ορόφου, RF χωρίς όροφο, ρητή αντιστοίχιση πρώτα', () => {
  const F = [{ f: 0 }, { f: 1 }, { f: 6 }];
  assert.equal(orofosSelidas('01', F), 1);
  assert.equal(orofosSelidas('00', F), 0);
  assert.equal(orofosSelidas('05', F), null);
  assert.equal(orofosSelidas('RF', F), null);
  assert.equal(orofosSelidas('00', F, { '00': 6 }), 6);
  assert.equal(orofosSelidas('01', F, { '01': null }), null);
  assert.equal(orofosSelidas('RF', F, { RF: 6 }), 6);
});

test('apotypomaPigis: αλλάζει με αναθεώρηση, katopseis.json, αντιστοίχιση', () => {
  const b = { anatheorisi: 'P07', md5: 'a', fakelos: 'f', katopseisJson: '{}', antistoixia: null };
  const a = apotypomaPigis(b);
  assert.equal(a, apotypomaPigis({ ...b }));
  for (const d of [{ anatheorisi: 'P08' }, { katopseisJson: '{ }' }, { antistoixia: { '00': 0 } }, { fakelos: 'g' }]) assert.notEqual(apotypomaPigis({ ...b, ...d }), a);
});

const KATOPSEIS = { ekdosi: 1, ifc: { arxeio: 'm.ifc', sha256: '' }, orofoi: [{ orofos: '00', dxf: 'A.dxf' }, { orofos: '01', dxf: 'B.dxf' }, { orofos: 'RF', dxf: 'C.dxf' }] };
const DXF = {
  'A.dxf': dxfApo([LINE('S-COLS', 0, 0, 1, 0), LINE('A-WALL', 0, 0, 0, 1)]),
  'B.dxf': dxfApo([LINE('A-WALL', 0, 0, 3, 0), ['0', 'TEXT', '8', 'A-AREA-IDEN', '10', '1', '20', '1', '40', '0.2', '1', 'WC', '50', '90']]),
  'C.dxf': dxfApo([LINE('A-WALL', 0, 0, 1, 1)]),
};

test('xtiseKatopsi: όροφοι σελίδας, στρώσεις ταξινομημένες, κείμενα με layer, RF στο xoris_orofo', () => {
  const km = xtiseKatopsi({ katopseis: KATOPSEIS, dxf: DXF, floorsSelidas: [{ f: 0 }, { f: 1 }], pigi: { anatheorisi: 'P07' } });
  assert.equal(km.ekdosi, 1);
  assert.deepEqual(Object.keys(km.floors), ['0', '1']);
  assert.deepEqual(km.floors[0].map(x => x.l), ['A-WALL', 'S-COLS']);
  assert.deepEqual(km.keimena[1], [[1, 1, 0.2, 'WC', 90, 'A-AREA-IDEN']]);
  assert.deepEqual(km.xoris_orofo, ['RF']);
  assert.throws(() => xtiseKatopsi({ katopseis: KATOPSEIS, dxf: DXF, floorsSelidas: [{ f: 0 }, { f: 1 }], antistoixia: { '01': 0 } }), /δύο όροφοι/);
  assert.throws(() => xtiseKatopsi({ katopseis: { ...KATOPSEIS, ekdosi: 2 }, dxf: DXF, floorsSelidas: [] }), /έκδοση/);
});

test('seJs / diavaseJs: πάνε και έρχονται· χαλασμένο = null', () => {
  const km = { ekdosi: 1, floors: { 0: [] } };
  assert.deepEqual(diavaseJs(seJs(km)), km);
  assert.equal(diavaseJs('ELEGXOI.ergo({})'), null);
  assert.equal(diavaseJs('ELEGXOI.katopsiMontelou({x)'), null);
  assert.equal(diavaseJs(''), null);
});

test('elegxeRythmisi: υποχρεωτικά πεδία και μορφή αντιστοίχισης', () => {
  const r = { mitroo: 'm', katopseis: 'k', kodikos: 'K' };
  assert.equal(elegxeRythmisi(r, 'e'), r);
  assert.throws(() => elegxeRythmisi(null, 'e'), /katopsi_montelou/);
  assert.throws(() => elegxeRythmisi({ ...r, kodikos: '' }, 'e'), /kodikos/);
  assert.throws(() => elegxeRythmisi({ ...r, antistoixia: [1] }, 'e'), /antistoixia/);
});

test('arxeia.js: το katopsi_montelo.js είναι αρχείο δεδομένων· meProairetika μόνο όταν υπάρχει', () => {
  assert.deepEqual(antistoixia(ARXEIO_EXODOU), { kleidi: ['katopsi_montelo'], synartisi: 'katopsiMontelou' });
  const A = ['katopsi.js', 'elegxos_nok.js'];
  assert.deepEqual(meProairetika(A, () => false), A);
  assert.deepEqual(meProairetika(A, () => true), [...A, 'katopsi_montelo.js']);
  assert.deepEqual(meProairetika([...A, 'katopsi_montelo.js'], () => true), [...A, 'katopsi_montelo.js'], 'όχι διπλό');
  assert.deepEqual(A, ['katopsi.js', 'elegxos_nok.js'], 'δεν αλλάζει τον πίνακα εισόδου');
});

test('trexe: συνθετικός φάκελος — γράφει, μετά «ίδιο», φύλακες sha256 / md5, χωρίς φάκελο αναθεώρησης', () => {
  const riza = mkdtempSync(join(tmpdir(), 'km-'));
  try {
    const sha = b => createHash('sha256').update(b).digest('hex'), md5 = b => createHash('md5').update(b).digest('hex');
    const claude = join(riza, '_CLAUDE'), bim = join(claude, 'BIM'), elegxoi = join(claude, 'ΕΛΕΓΧΟΙ');
    const kat = join(riza, 'bim', 'anaphores', 'katopseis_P07');
    for (const d of [bim, elegxoi, kat]) mkdirSync(d, { recursive: true });
    const ifc = Buffer.from('ISO-10303-21; συνθετικό');
    writeFileSync(join(bim, 'm.ifc'), ifc);
    writeFileSync(join(elegxoi, 'ergo.js'), `ELEGXOI.ergo(${JSON.stringify({ id: 'e', orofoi: [{ f: 0 }, { f: 1 }] })});`);
    const mitroo = join(bim, 'ΜΗΤΡΩΟ.json');
    writeFileSync(mitroo, JSON.stringify({ MONTELA: [{ kodikos: 'K', anatheorisi: 'P07', imerominia: '21/12/2026', md5: md5(ifc), arxeio: 'BIM\\m.ifc' }] }));
    const orofoi = KATOPSEIS.orofoi.map(o => { writeFileSync(join(kat, o.dxf), DXF[o.dxf]); return { ...o, sha256: sha(Buffer.from(DXF[o.dxf])) }; });
    const grapseKat = (x = {}) => writeFileSync(join(kat, 'katopseis.json'), JSON.stringify({ ...KATOPSEIS, ifc: { arxeio: 'm.ifc', sha256: sha(ifc) }, orofoi, ...x }));
    grapseKat();
    const rythmisi = { mitroo, katopseis: join(riza, 'bim'), kodikos: 'K' }, log = () => {};
    const run = (x = {}) => trexe({ ergo: 'e', fakelos: elegxoi, rythmisi, log, ...x });

    assert.equal(run({ elegxos: true }).katastasi, 'elegxos');
    assert.equal(run().katastasi, 'grafike');
    const km = diavaseJs(readFileSync(join(elegxoi, ARXEIO_EXODOU), 'utf8'));
    assert.equal(km.pigi.anatheorisi, 'P07');
    assert.equal(km.pigi.fakelos, 'katopseis_P07');
    assert.deepEqual(Object.keys(km.floors), ['0', '1']);
    assert.equal(run().katastasi, 'idio');

    grapseKat({ ifc: { arxeio: 'm.ifc', sha256: 'f'.repeat(64) } });
    assert.throws(() => run(), /δεν βγήκε από το IFC/);
    grapseKat();
    writeFileSync(join(kat, 'A.dxf'), DXF['A.dxf'] + '\n');
    assert.throws(() => run({ elegxos: true }), /sha256/);   // το --elegxos περνά πάντα από τους φύλακες
    writeFileSync(join(kat, 'A.dxf'), DXF['A.dxf']);
    writeFileSync(join(bim, 'm.ifc'), 'άλλο');
    assert.throws(() => run({ elegxos: true }), /md5/);
    writeFileSync(join(bim, 'm.ifc'), ifc);

    writeFileSync(mitroo, JSON.stringify({ MONTELA: [{ kodikos: 'K', anatheorisi: 'P08', md5: md5(ifc), arxeio: 'BIM\\m.ifc' }] }));
    const r = run();
    assert.equal(r.katastasi, 'xoris_katopseis');
    assert.equal(r.palia, 'P07', 'το παλιό αρχείο μένει');
  } finally { rmSync(riza, { recursive: true, force: true }); }
});
