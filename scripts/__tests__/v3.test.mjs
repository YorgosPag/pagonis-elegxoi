// Viewer 3D v3 (Φ1): ο ΟΡΟΣ των ανεξάρτητων modules, το πακέτο, η τοπική three.js και η καθαρή λογική.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as L from '../../public/v3/logiki.js';
import { Gegonota } from '../../public/v3/gegonota.js';
import { MONTELO_RE } from '../kanones_public.mjs';
import { MONTELO_ARXEIO, arxeioGia } from '../v3_dokimi.mjs';

const V3 = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/v3');
const pkg = JSON.parse(readFileSync(join(V3, 'package.json'), 'utf8'));
// Κάθε .js του φακέλου (εκτός από τον κώδικα της σελίδας-δοκιμής) εξάγεται με το wildcard «./*»: νέο module = νέο αρχείο, χωρίς αλλαγή στο package.json.
const MODULES = readdirSync(V3).filter(f => f.endsWith('.js') && f !== 'dokimi.js');
const keimeno = f => readFileSync(join(V3, f), 'utf8');
// χωρίς σχόλια και κείμενα, για να μη μετρά μια λέξη μέσα σε σχόλιο
const kodikas = f => keimeno(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1').replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, "''");

test('ΟΡΟΣ: κανένα module του πακέτου δεν αγγίζει καθολικά της σελίδας (document, window, localStorage, ELEGXOI…)', () => {
  // querySelector ΜΟΝΟ πάνω σε στοιχεία που έφτιαξε το ίδιο το module (π.χ. lista.querySelector): το document απαγορεύεται
  const APAGOREVMENA = /\b(document|window|globalThis\.document|localStorage|sessionStorage|ELEGXOI3D_LIB|ELEGXOI3D|ELEGXOI|E\.orofoi|getElementById)\b/;
  for (const f of MODULES) {
    const k = kodikas(f).replace(/\b(ownerDocument|canvas\.ownerDocument|egg\.defaultView)\b/g, '');
    const m = APAGOREVMENA.exec(k);
    assert.equal(m, null, `${f}: «${m?.[0]}»`);
  }
});

test('ΟΡΟΣ: imports μόνο σχετικά ή three / three/addons (χωρίς React, Next, CDN)', () => {
  for (const f of MODULES) {
    for (const [, spec] of keimeno(f).matchAll(/^\s*(?:import|export)\b[^'"]*?from\s+['"]([^'"]+)['"]/gm)) {
      assert.ok(spec.startsWith('./') || spec === 'three' || spec.startsWith('three/addons/'), `${f}: import «${spec}»`);
      if (spec.startsWith('./')) assert.ok(existsSync(join(V3, spec)), `${f}: λείπει ${spec}`);
    }
  }
});

test('package.json: ES module, exports προς αρχεία που υπάρχουν, three ως peerDependency 0.170.0', () => {
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.private, true);
  assert.equal(pkg.peerDependencies.three, '0.170.0');
  assert.equal(pkg.exports['.'], './index.js');
  assert.equal(pkg.exports['./*'], './*.js');
  assert.deepEqual(pkg.files, ['*.js', 'eikonidia/sprite.js', '!dokimi.js', 'package.json']);
  for (const f of MODULES) assert.ok(existsSync(join(V3, f)), `module: ${f}`);
  // κάθε module του φακέλου είναι στο πακέτο (εκτός από τον κώδικα της σελίδας-δοκιμής)
  assert.ok(!MODULES.includes('dokimi.js') && pkg.files.includes('!dokimi.js') && !pkg.files.some(f => f.startsWith('vendor')));
});

test('index.js εξάγει dimiourgia, dentroUI, logiki, EKDOSI = έκδοση του package.json', () => {
  const k = keimeno('index.js');
  for (const s of ['dimiourgia', 'dentroUI', 'dentroDedomena', 'Gegonota', 'logiki']) assert.match(k, new RegExp(`\\b${s}\\b`));
  assert.match(k, new RegExp(`EKDOSI = '${pkg.version.replace(/\./g, '\\.')}'`));
});

test('three.js στο vendor: ακέραια αρχεία (SHA256SUMS), r170, άδεια MIT', () => {
  const VEN = join(V3, 'vendor/three');
  const grammes = readFileSync(join(VEN, 'SHA256SUMS'), 'utf8').trim().split('\n');
  const dilomena = new Set();
  for (const g of grammes) {
    const [, hash, f] = /^([0-9a-f]{64}) \*?(.+)$/.exec(g);
    dilomena.add(f);
    assert.equal(createHash('sha256').update(readFileSync(join(VEN, f))).digest('hex'), hash, f);
  }
  const ola = [];
  const perpatisi = d => { for (const e of readdirSync(join(VEN, d), { withFileTypes: true })) { const p = d ? `${d}/${e.name}` : e.name; if (e.isDirectory()) perpatisi(p); else if (p !== 'SHA256SUMS') ola.push(p); } };
  perpatisi('');
  assert.deepEqual(ola.sort(), [...dilomena].sort(), 'κάθε αρχείο του vendor είναι δηλωμένο, και μόνο αυτά');
  assert.match(readFileSync(join(VEN, 'LICENSE'), 'utf8'), /The MIT License/);
  assert.match(readFileSync(join(VEN, 'build/three.module.min.js'), 'utf8'), /REVISION\s*=\s*"170"|"170"/);
  assert.match(readFileSync(join(VEN, 'examples/jsm/libs/meshopt_decoder.module.js'), 'utf8'), /MIT License/);
});

test('dokimi.html: το import map λύνεται σε αρχεία, κανένα εξωτερικό script, κανένα αρχείο μοντέλου', () => {
  const html = keimeno('dokimi.html');
  const map = JSON.parse(/<script type="importmap">([\s\S]*?)<\/script>/.exec(html)[1]).imports;
  assert.ok(existsSync(join(V3, map.three)));
  for (const f of ['controls/OrbitControls.js', 'loaders/GLTFLoader.js', 'libs/meshopt_decoder.module.js', 'utils/BufferGeometryUtils.js']) assert.ok(existsSync(join(V3, map['three/addons/'], f)), f);
  assert.doesNotMatch(html, /<script[^>]+src=["']https?:/);
  assert.deepEqual([...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)/g)].map(m => m[1]), ['./dokimi.js'], 'μόνο ο δικός της κώδικας');
  assert.doesNotMatch(keimeno('dokimi.js'), /ELEGXOI|index\.html['"]/);
  const arxeia = []; const p = d => { for (const e of readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) p(join(d, e.name)); else arxeia.push(join(d, e.name).replace(/\\/g, '/')); } }; p(V3);
  assert.deepEqual(arxeia.filter(f => MONTELO_RE.test(f)), []);
});

test('server δοκιμής: μόνο public/ και μόνο montelo_3d_index.json / montelo_3d_*.glb, τίποτα έξω από τη ρίζα', () => {
  const PUB = resolve('/tmp/pub'), MON = resolve('/tmp/mon');
  assert.equal(arxeioGia('/v3/dokimi.html', PUB, MON), join(PUB, 'v3/dokimi.html'));
  assert.equal(arxeioGia('/_montelo/montelo_3d_5.glb', PUB, MON), join(MON, 'montelo_3d_5.glb'));
  assert.equal(arxeioGia('/_montelo/montelo_3d_index.json', PUB, MON), join(MON, 'montelo_3d_index.json'));
  for (const u of ['/_montelo/montelo_3d_5.bin', '/_montelo/../config.json', '/_montelo/%2e%2e/x.glb', '/../config.json', '/%2e%2e/config.json', '/.git/config', '/v3/%2e%2e/%2e%2e/config.json', '/_montelo/ΜΗΤΡΩΟ.json']) {
    const f = arxeioGia(u, PUB, MON);
    assert.ok(f === null || f.startsWith(PUB), `${u} → ${f}`);
  }
  assert.equal(arxeioGia('/_montelo/montelo_3d_5.glb', PUB, null), null);
  // Φ1β-5: κρυφά ΜΕΤΑ το normalize, και με «\» (Windows)
  for (const u of ['/x\\.git\\config', '/v3\\.katastasi\\x.json', '/v3/.krymmeno.js', '/v3/a/..\\.git/config', '/.katastasi/kolokytha.json', '/v3/%5c.git%5cconfig']) assert.equal(arxeioGia(u, PUB, MON), null, u);
  assert.equal(arxeioGia('/v3/pyrinas.js', PUB, MON), join(PUB, 'v3/pyrinas.js'));
  assert.equal(arxeioGia('/v3/', PUB, MON), join(PUB, 'v3/index.html'));
  assert.ok(!MONTELO_ARXEIO.test('montelo_3d_../x.glb'));
});

// --- καθαρή λογική
test('κάτοψη ↔ 3D: x ίδιο, z = −y, και αντίστροφα', () => {
  assert.deepEqual(L.katopsiSe3d(3, 4), { x: 3, z: -4 });
  assert.deepEqual(L.tridiastatoSeKatopsi(3, -4), { x: 3, y: 4 });
  const p = L.katopsiSe3d(-12.5, 7.25);
  assert.deepEqual(L.tridiastatoSeKatopsi(p.x, p.z), { x: -12.5, y: 7.25 });
});

test('όροφοι που φαίνονται: Μόνο / Ως εδώ / Όλο', () => {
  const s = ['0', '1', '2', '3', 'st'];
  assert.deepEqual(L.orofoiOratoi(s, '2', 'one'), ['2']);
  assert.deepEqual(L.orofoiOratoi(s, '2', 'upto'), ['0', '1', '2']);
  assert.deepEqual(L.orofoiOratoi(s, '2', 'all'), s);
});

test('κλειδί στοιχείου όροφος#id ↔ πίσω, μοναδικά', () => {
  assert.equal(L.kleidi('5', 12), '5#12');
  assert.deepEqual(L.apoKleidi('st#3'), { orofos: 'st', id: 3 });
  assert.deepEqual(L.monadika(['5#1', '5#1', '4#1', '5#2']), ['5#1', '4#1', '5#2']);
});

test('κύκλος επιλογής: ίδιο σημείο → επόμενο, άλλο σημείο / λίστα / χρόνος → από την αρχή', () => {
  const k = ['5#1', '5#2', '5#3'];
  let s = L.kyklosEpilogis(null, { x: 100, y: 100, t: 0 }, k);
  assert.equal(s.i, 0);
  s = L.kyklosEpilogis(s, { x: 102, y: 99, t: 500 }, k); assert.equal(s.i, 1);
  s = L.kyklosEpilogis(s, { x: 100, y: 100, t: 900 }, k); assert.equal(s.i, 2);
  s = L.kyklosEpilogis(s, { x: 100, y: 100, t: 1300 }, k); assert.equal(s.i, 0, 'μετά το τελευταίο ξαναγυρνά στο πρώτο');
  assert.equal(L.kyklosEpilogis(s, { x: 120, y: 100, t: 1400 }, k).i, 0, 'άλλο σημείο');
  assert.equal(L.kyklosEpilogis(s, { x: 100, y: 100, t: 9000 }, k).i, 0, 'πολύς χρόνος');
  assert.equal(L.kyklosEpilogis(s, { x: 100, y: 100, t: 1500 }, ['4#9']).i, 0, 'άλλη λίστα');
  assert.equal(L.kyklosEpilogis(s, { x: 100, y: 100, t: 1500 }, []).i, -1, 'κενό');
});

test('κύβος: έδρα / ακμή / γωνία από το σημείο πάνω στον κύβο', () => {
  assert.deepEqual(L.kateythynsiKyvou([0, 0.5, 0]), [0, 1, 0]);
  assert.deepEqual(L.kateythynsiKyvou([0.5, 0.45, 0]), [1, 1, 0]);
  assert.deepEqual(L.kateythynsiKyvou([-0.45, 0.5, 0.42]), [-1, 1, 1]);
});

test('κουτί τομής: 6 επίπεδα που κοιτούν προς τα μέσα (το κέντρο κρατιέται, τα έξω κόβονται)', () => {
  const ep = L.epipedaKoutiou([0, 0, 0], [2, 4, 6]);
  assert.equal(ep.length, 6);
  const apostasi = (e, p) => e.n[0] * p[0] + e.n[1] * p[1] + e.n[2] * p[2] + e.c;
  for (const e of ep) assert.ok(apostasi(e, [1, 2, 3]) > 0);
  for (const p of [[-1, 2, 3], [3, 2, 3], [1, -1, 3], [1, 5, 3], [1, 2, -1], [1, 2, 7]]) assert.ok(ep.some(e => apostasi(e, p) < 0), String(p));
});

test('στατιστικά καρέ: fps, p95, 1% χαμηλά', () => {
  const st = L.statistikaKare([...Array(98).fill(16), 50, 50]);   // 2% αργά καρέ: φαίνονται στο p99
  assert.equal(st.kare, 100);
  assert.equal(st.p50_ms, 16);
  assert.equal(st.max_ms, 50);
  assert.ok(st.fps > 55 && st.fps < 61, String(st.fps));
  assert.equal(st.xamila1_fps, 20, String(st.xamila1_fps));
  assert.equal(L.statistikaKare([]).kare, 0);
});

test('αναζήτηση: χωρίς τόνους και πεζά/κεφαλαία, όλες οι λέξεις', () => {
  assert.ok(L.tairiazei('ΤΕΛΑΡΟ Κουφώματος 5ος όροφος', 'τελαρο ΚΟΥΦΩΜΑΤΟΣ'));
  assert.ok(!L.tairiazei('ΤΕΛΑΡΟ', 'τελαρο κολώνα'));
  assert.ok(L.tairiazei('οτιδήποτε', '  '));
  assert.equal(L.etiketa({ kod: 'Κ12', n: 'ΚΟΛΩΝΑ_5_12' }), 'Κ12');
  assert.equal(L.etiketa({ n: 'ΚΟΛΩΝΑ_5_12' }), 'ΚΟΛΩΝΑ_5_12');
});

test('γεγονότα: on/off, ένας ακροατής που σκάει δεν σταματά τους άλλους', () => {
  const g = new Gegonota(), log = [];
  const orig = console.error; console.error = () => {};
  try {
    const off = g.on('x', v => log.push(['a', v]));
    g.on('x', () => { throw new Error('σκάει'); });
    g.on('x', v => log.push(['c', v]));
    g.emit('x', 1); off(); g.emit('x', 2);
  } finally { console.error = orig; }
  assert.deepEqual(log, [['a', 1], ['c', 1], ['c', 2]]);
});

test('3D-ΦΙΝ-01 (#88): ρόλος στρώσης από το υλικό του IFC · φινίρισμα μπροστά από μόνωση, μόνωση μπροστά από φέροντα', () => {
  const r = L.rolosStrosis;
  for (const y of ['ΤΟΙΧ_ΧΡΩΜΑ_ΛΕΥΚΟ', 'ΤΟΙΧ_ΣΟΒΑΣ', 'ΔΑΠ_ΠΛΑΚΑΚΙ_60Χ60', 'ΔΑΠ_ΤΣΙΜΕΝΤΟΚΟΝΙΑ', 'ΛΙΘ_ΜΑΡΜΑΡΟ_ΚΑΒΑΛΑΣ', 'ΠΛΑΚΑΚΙ_ΕΞΩΣΤΗ', 'ΜΑΡΜΑΡΟΠΟΔΙΑ', 'Σοβάς', 'ΔΑΠΕΔΟ_ΠΛΑΚΑΚΙ_ΕΣΩΤ']) assert.equal(r(y), 'finirisma', y);
  for (const y of ['ΜΟΝ_XPS', 'ΜΟΝ_ΣΤΕΓΑΝΩΣΗ', 'ETICS_EPS_10_ΓΡΑΦΙΤΗΣ', 'ΘΕΡΜΟΜΟΝΩΣΗ_EPS']) assert.equal(r(y), 'monosi', y);
  for (const y of ['ΦΕΡ_ΣΚΥΡΟΔΕΜΑ', 'ΤΟΙΧ_ΤΟΥΒΛΟ', 'ΣΚΥΡΟΔΕΜΑ_ΓΚΡΙ', 'ΠΛΑΚΑ', 'ΚΟΥΦ_ΡΟΛΟ', 'ΜΕΤ_ΚΑΓΚΕΛΟ', '', null, undefined]) assert.equal(r(y), 'vasi', String(y));
  // μικρότερο offset = πιο κοντά στην κάμερα· όλα θετικά, ώστε οι ακμές (χωρίς offset) να μένουν μπροστά
  const u = y => L.offsetStrosis(y).polygonOffsetUnits;
  assert.ok(u('ΔΑΠ_ΠΛΑΚΑΚΙ') < u('ΜΟΝ_XPS') && u('ΜΟΝ_XPS') < u('ΦΕΡ_ΣΚΥΡΟΔΕΜΑ'));
  assert.ok(Object.values(L.OFFSET_ROLOU).every(([f, n]) => f === L.OFFSET_KLISIS && n > 0), 'ίδια κλίση για όλους τους ρόλους: τη σειρά τη δίνουν τα units');
  assert.deepEqual(L.offsetStrosis('ΦΕΡ_ΣΚΥΡΟΔΕΜΑ'), { polygonOffset: true, polygonOffsetFactor: L.OFFSET_KLISIS, polygonOffsetUnits: 3 });
});

test('3D-ΦΙΝ-01 (#88, μέρος 2): φινίρισμα μόνο από κοντά, ομαλή μετάβαση κατά μ. ανά pixel', () => {
  const { apo, eos } = L.LOD_FINIRISMATOS;
  assert.ok(apo > 0 && eos > apo);
  assert.equal(L.oratotitaFinirismatos(0.002), 1);             // από κοντά: πλήρως
  assert.equal(L.oratotitaFinirismatos(apo), 1);
  assert.equal(L.oratotitaFinirismatos(eos), 0);               // όλο το κτίριο: καθόλου
  assert.equal(L.oratotitaFinirismatos(1), 0);
  assert.ok(Math.abs(L.oratotitaFinirismatos((apo + eos) / 2) - 0.5) < 1e-9);
  let pro = 1;                                                 // μονότονη, χωρίς πήδημα
  for (let i = 0; i <= 100; i++) {
    const a = L.oratotitaFinirismatos(apo + (eos - apo) * i / 100);
    assert.ok(a <= pro + 1e-12 && pro - a < 0.02); pro = a;
  }
  assert.equal(L.oratotitaFinirismatos(NaN), 1);               // άγνωστη κλίμακα: ορατό, ποτέ κενό
  assert.ok(L.finirismaOrato(apo) && !L.finirismaOrato(eos));
  // ~25 μ. με FOV 38° σε οθόνη 900 px πέφτει μέσα στη μετάβαση
  const m25 = 2 * 25 * Math.tan(19 * Math.PI / 180) / 900;
  assert.ok(m25 > apo && m25 < eos);
});

test('ΕΠΙΛ-01 (#87): κύκλος του Tab, ένδειξη «2 από 4», όριο ακτινών του περάσματος', () => {
  assert.deepEqual([0, 1, 2, 3].map(i => L.kyklosTab(i, 4)), [1, 2, 3, 0]);
  assert.deepEqual([0, 1, 2, 3].map(i => L.kyklosTab(i, 4, -1)), [3, 0, 1, 2]);
  assert.equal(L.kyklosTab(-1, 3), 0);
  assert.equal(L.kyklosTab(-1, 3, -1), 2);
  assert.equal(L.kyklosTab(0, 0), -1);
  assert.equal(L.endeixiKyklou(1, 4), '2 από 4');
  assert.equal(L.endeixiKyklou(0, 1), '', 'ένα στοιχείο: καμία ένδειξη');
  assert.equal(L.endeixiKyklou(-1, 3), '');
  assert.equal(L.anamoniAktinas(1000, -Infinity), 0);
  assert.equal(L.anamoniAktinas(1000, 980), L.PERASMA_MS - 20);
  assert.equal(L.anamoniAktinas(1000, 900), 0);
  assert.ok(L.PERASMA_MS >= 16, 'το πολύ μία ακτίνα ανά καρέ (60 Hz)');
});
