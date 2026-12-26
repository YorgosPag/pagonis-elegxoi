// ΚΑΤ-ΕΡΓ-01 (Γιώργος 21/12/2026): εργαλεία της κάτοψης 2D (μέτρηση με έλξη, εστίαση), θέματα στην κάτοψη, αποτύπωμα του
// επιλεγμένου στοιχείου 3D στην κάτοψη. Καθαρή λογική, χωρίς browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as EK from '../../public/v3/ergaleia_katopsis.js';
import { elxi, grammesElxis, morfiApostasis, keimenoMetrisis, plaisioEstiasis, svgElxis, svgMetrisis, apostasi, plisiesteroSeTmima } from '../../public/v3/ergaleia_katopsis.js';
import { trigonaStoixeion, perigramma, kyrtoPerivlima, apoKouti, apotypomaStoixeiou, svgApotypomaton, ORIO_STOIXEION } from '../../public/v3/apotypoma_3d.js';
import { karfitsesKatopsis, svgKarfitson, kentroKoution } from '../../public/v3/themata_katopsis.js';
import { egkyroSimeioKatopsis, egkyroThema3d, themaDiorthosis, arxeiaThematos } from '../../public/v3/themata_bcf.js';
import { eggrafiApoThema, themaApoEggrafi } from '../../public/v3/themata_vasi.js';
import { XROMATA_KATASTASIS } from '../../public/v3/karfitses.js';
import { koutiOthonis, enosiOrthogonion, thesiKoumpiou, thesiMenou, stoixeiaMenou, epomenoEnergo, syrsimoDexiou, KENO } from '../../public/v3/grigoro_thema.js';

// ---------- μέτρηση ----------
test('ΚΑΤ-ΕΡΓ-01 έλξη: η κορυφή κερδίζει την ακμή μέσα στην ανοχή, μετά η ακμή, αλλιώς ελεύθερο σημείο', () => {
  const g = grammesElxis([{ s: [[0, 0], [4, 0], [4, 3], [0, 3]], kleisti: true }, { s: [10, 0, 10, 5] }, { s: null }, { s: [[1, 'x']] }]);
  assert.equal(g.length, 2);
  assert.deepEqual(g[1], { s: [[10, 0], [10, 5]], kleisti: false });
  assert.deepEqual(elxi([4.05, 2.96], g, 0.1), { x: 4, y: 3, eidos: 'koryfi' });
  assert.deepEqual(elxi([2, 0.04], g, 0.1), { x: 2, y: 0, eidos: 'akmi' });
  assert.deepEqual(elxi([0.04, 1.5], g, 0.1), { x: 0, y: 1.5, eidos: 'akmi' }, 'κλειστό πολύγωνο: και η ακμή τελευταίο → πρώτο');
  assert.deepEqual(elxi([10.05, 2], g, 0.1), { x: 10, y: 2, eidos: 'akmi' });
  assert.deepEqual(elxi([7, 7], g, 0.1), { x: 7, y: 7, eidos: null });
  assert.deepEqual(elxi([10, 5.5], g, 0.1), { x: 10, y: 5.5, eidos: null }, 'ανοιχτή γραμμή: όχι ακμή πέρα από το άκρο');
  assert.equal(elxi(null, g, 1), null);
  assert.deepEqual(plisiesteroSeTmima([5, 5], [0, 0], [0, 0]).simeio, [0, 0]);
});

test('ΚΑΤ-ΕΡΓ-01 μέτρηση: μέτρα με 2 δεκαδικά, ελληνική γραφή, Δx / Δy', () => {
  assert.equal(morfiApostasis(3.254), '3,25 μ.');
  assert.equal(morfiApostasis(0), '0,00 μ.');
  assert.equal(morfiApostasis(1234.5), '1.234,50 μ.');
  assert.equal(morfiApostasis(NaN), '—');
  assert.equal(morfiApostasis(-1), '—');
  const a = { x: 0, y: 0 }, b = { x: 3, y: -4 };
  assert.equal(apostasi(a, b), 5);
  assert.equal(keimenoMetrisis(a, b), '5,00 μ. · Δx 3,00 · Δy 4,00');
});

test('ΚΑΤ-ΕΡΓ-01 εστίαση: ένωση κουτιών με περιθώριο, ελάχιστο μέγεθος, κενό → null', () => {
  assert.deepEqual(plaisioEstiasis([{ x: 0, y: -5, width: 4, height: 2 }, { x: 6, y: -4, width: 1, height: 1 }], 1), [-1, -6, 9, 4]);
  assert.deepEqual(plaisioEstiasis([{ x: 2, y: 2, width: 0, height: 0 }], 0, 2), [1, 1, 2, 2]);
  assert.equal(plaisioEstiasis([]), null);
  assert.equal(plaisioEstiasis([{ x: NaN, y: 0, width: 1, height: 1 }]), null);
});

test('ΚΑΤ-ΕΡΓ-01 SVG μέτρησης: y ανάποδα, σημάδι ανά είδος έλξης, σταθερό μέγεθος οθόνης', () => {
  assert.match(svgElxis({ x: 1, y: 2, eidos: 'koryfi' }, 0.01), /^<rect class="k2-elxi k2-elxi-koryfi" x="0.94" y="-2.06" width="0.12" height="0.12"\/>$/);
  assert.match(svgElxis({ x: 1, y: 2, eidos: 'akmi' }, 0.01), /k2-elxi-akmi/);
  assert.match(svgElxis({ x: 1, y: 2, eidos: null }, 0.01), /k2-elxi-eleuthero/);
  assert.equal(svgElxis({ x: 1, y: 2 }, 0), '');
  const s = svgMetrisis({ x: 0, y: 1 }, { x: 2, y: 3 }, 0.1);
  assert.match(s, /<line class="k2-metrisi" x1="0" y1="-1" x2="2" y2="-3"\/>/);
  assert.equal((s.match(/<circle/g) || []).length, 2);
});

// ---------- πηγή έλξης: DWG / Μοντέλο / Και τα δύο (συνθετικά δεδομένα) ----------
const EPIPEDA = [{ id: 'perioxes' }, { sh: 1, id: 'base' }, { sh: 1, id: 'model' }, { sh: 1, id: 'montelo', off: 1 }, { sh: 1, id: 'txt', data: 'texts' }];
const KF = { base: [{ k: 'a', s: [[0, 0, 4, 0]] }], model: [{ s: [[0, 0.06, 4, 0.06], [9, 9]] }], montelo: [{ l: 'A-WALL', s: [[0, 5, 4, 5, 4, 8]] }], texts: [[1, 1, 1, 'α']] };
const STOIXEIA = { perioxes: [{ g: 'P', p: [[0, 0], [4, 0], [4, 3]], h: [[[1, 1], [2, 1], [2, 2]]] }, { g: 'L', l: [[7, 0], [7, 3]] }, { g: 'T', x: 1, y: 1 }] };
const syllogi = (epilogi, kleista = []) => EK.syllogiElxis({ epipeda: EPIPEDA, anoixto: l => !kleista.includes(l.id), kf: KF, stoixeia: id => STOIXEIA[id], epilogi });
const piges = g => [...new Set(g.map(x => x.pigi))];

test('ΚΑΤ-ΕΛΞΗ-01 συλλογή: πιάνει και η «Κάτοψη μοντέλου»· κάθε γραμμή λέει την πηγή της· κλειστό επίπεδο δεν πιάνει', () => {
  const g = syllogi('dyo');
  assert.deepEqual(piges(g), ['dwg', 'montelo', 'perioxi']);
  assert.deepEqual(elxi([4.02, 8.01], g, 0.1), { x: 4, y: 8, eidos: 'koryfi', pigi: 'montelo' });
  assert.deepEqual(elxi([7.02, 1.5], g, 0.1), { x: 7, y: 1.5, eidos: 'akmi', pigi: 'perioxi' });
  assert.equal(elxi([9, 9], g, 0.1).eidos, null, 'σκέτο σημείο της τομής δεν ζωγραφίζεται, άρα ούτε πιάνει');
  assert.equal(elxi([4.02, 8.01], syllogi('dyo', ['montelo']), 0.1).eidos, null);
});

test('ΚΑΤ-ΕΛΞΗ-01 επιλογή: μόνο η επιλεγμένη πηγή πιάνει· άγνωστη επιλογή = «Και τα δύο»', () => {
  assert.deepEqual(piges(syllogi('dwg')), ['dwg']);
  assert.deepEqual(piges(syllogi('montelo')), ['montelo']);
  assert.deepEqual(elxi([0.01, 0.05], syllogi('dwg'), 0.1), { x: 0, y: 0, eidos: 'koryfi', pigi: 'dwg' });
  assert.deepEqual(elxi([0.01, 0.01], syllogi('montelo'), 0.1), { x: 0, y: 0.06, eidos: 'koryfi', pigi: 'montelo' });
  assert.deepEqual(piges(syllogi('')), ['dwg', 'montelo', 'perioxi']);
  assert.deepEqual(EK.EPILOGES_ELXIS.map(x => x[1]), ['Και τα δύο', 'DWG', 'Μοντέλο']);
  assert.equal(EK.EPILOGES_ELXIS[0][0], EK.PROEPILOGI_ELXIS);
});

test('ΚΑΤ-ΕΛΞΗ-01 «Και τα δύο»: το πιο κοντινό κερδίζει, κορυφή πριν από ακμή, και η ετικέτα το λέει', () => {
  const g = syllogi('dyo');
  assert.equal(elxi([2, 0.01], g, 0.1).pigi, 'dwg');
  assert.equal(elxi([2, 0.05], g, 0.1).pigi, 'montelo');
  assert.deepEqual(elxi([0, 0.05], g, 0.1), { x: 0, y: 0.06, eidos: 'koryfi', pigi: 'montelo' });
  const m = grammesElxis([{ s: [0, 0, 4, 0], pigi: 'dwg' }, { s: [2, 0.08, 2, 1], pigi: 'montelo' }]);
  assert.deepEqual(elxi([2, 0.01], m, 0.1), { x: 2, y: 0.08, eidos: 'koryfi', pigi: 'montelo' }, 'μακρύτερη κορυφή κερδίζει κοντινότερη ακμή');
  assert.equal(elxi([0, 0], g, 0.1).pigi, 'dwg', 'ισοπαλία DWG και περιοχής: το DWG, σε όποια σειρά κι αν ήρθαν τα επίπεδα');
});

test('ΚΑΤ-ΕΛΞΗ-01 κλειστό επίπεδο: λίγες λέξεις, ποτέ σιωπηλό άνοιγμα', () => {
  const k = (kleista, kf = KF) => EK.katastasiPigon({ epipeda: EPIPEDA, anoixto: l => !kleista.includes(l.id), kf });
  assert.deepEqual(k([]), { dwg: 'anoixto', montelo: 'anoixto' });
  assert.deepEqual(k(['montelo']), { dwg: 'anoixto', montelo: 'anoixto' }, 'φτάνει ένα ανοιχτό επίπεδο του μοντέλου');
  const kl = k(['base', 'model', 'montelo']);
  assert.deepEqual(kl, { dwg: 'kleisto', montelo: 'kleisto' });
  assert.equal(EK.minimaPigis('dwg', kl), 'DWG: κλειστό επίπεδο');
  assert.equal(EK.minimaPigis('dyo', kl), 'DWG: κλειστό επίπεδο · Μοντέλο: κλειστό επίπεδο');
  const x = k([], { base: KF.base });
  assert.equal(EK.minimaPigis('montelo', x), 'Μοντέλο: δεν υπάρχει στον όροφο');
  assert.equal(EK.minimaPigis('dyo', x), '');
  assert.equal(EK.minimaPigis('dwg', x), '');
});

test('ΚΑΤ-ΕΛΞΗ-01 σημάδι: φαίνεται πάντα, και μετά το δεύτερο κλικ· ετικέτα μόνο όπου έπιασε', () => {
  const a = { x: 0, y: 0 }, b = { x: 4, y: 0 }, e = { x: 1, y: 2, eidos: 'akmi', pigi: 'montelo' };
  assert.equal(EK.svgErgaleiou({ a: null, b: null, e: null }, 0.01), '');
  assert.match(EK.svgErgaleiou({ a: null, b: null, e }, 0.01), /k2-elxi-akmi.*<text class="k2-elxi-et" transform="translate\(1 -2\) scale\(0.01\)"[^>]*>μοντέλο<\/text>/);
  const s = EK.svgErgaleiou({ a, b, e }, 0.01);
  assert.match(s, /x2="4".*k2-elxi-akmi/, 'η γραμμή μένει ως το τέλος της, το σημάδι ακολουθεί τον δείκτη');
  const el = EK.svgErgaleiou({ a: null, b: null, e: { x: 1, y: 2, eidos: null } }, 0.01);
  assert.match(el, /k2-elxi-eleuthero/); assert.doesNotMatch(el, /<text/);
  assert.match(EK.svgEtiketasElxis({ ...e, pigi: 'dwg' }, 0.01), />DWG</);
  assert.match(EK.svgEtiketasElxis({ ...e, pigi: 'perioxi' }, 0.01), />περιοχή ελέγχου</);
});

// Η καλωδίωση της σελίδας: τρέχει το ίδιο το κομμάτι του public/index.html με ψεύτικο DOM
const SELIDA = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
function kalodiosi() {
  const arxi = SELIDA.indexOf('  // --- γεωμετρία έλξης'), telos = SELIDA.indexOf('  // --- πέρασμα (hover)', arxi);
  assert.ok(arxi > 0 && telos > arxi, 'το κομμάτι της μέτρησης υπάρχει στη σελίδα');
  const sel = { value: 'dyo' }, st = { f: 1, c: 'x', on: {} }, gM = { innerHTML: '' }, KMO = [], K = { floors: { 1: { base: KF.base } } }, x = { minima: '' };
  const f = new Function('EK', '$', 'st', 'gM', 'KMO', 'K', 'EPIPEDA', 'pes', `
    let elxiCache = null, metr = {a: null, b: null, e: null}, ergaleio = 'metrisi', teleftaio = {clientX: 2, clientY: 5.02}, Y = null;
    const ptrs = new Map(), vk = () => '', C = () => '', items = () => [], isOn = l => st.on[l.id] !== false, allLayers = () => EPIPEDA;
    const klimaka = () => 0.01, simeio = (a, b) => [a, b];
    ${SELIDA.slice(arxi, telos)}
    return { arxiMetrisis, ananeosePigi, metr: () => metr };`);
  return { ...f(EK, () => sel, st, gM, KMO, K, EPIPEDA, t => { x.minima = t; }), sel, st, gM, KMO, K, x };
}

test('ΚΑΤ-ΕΛΞΗ-01 σελίδα: το σημάδι ανανεώνεται χωρίς κίνηση όταν φορτωθεί το μοντέλο, κλείσει επίπεδο ή αλλάξει η πηγή', () => {
  const s = kalodiosi();
  s.arxiMetrisis();
  assert.match(s.gM.innerHTML, /k2-elxi-eleuthero/, 'σημάδι αμέσως, και στο ελεύθερο σημείο');
  s.K.floors[1].montelo = KF.montelo; s.KMO.push('1');   // η κάτοψη του μοντέλου φορτώνεται αργότερα
  s.ananeosePigi();
  assert.match(s.gM.innerHTML, /k2-elxi-akmi.*μοντέλο/);
  s.sel.value = 'dwg'; s.sel.onchange();
  assert.match(s.gM.innerHTML, /k2-elxi-eleuthero/);
  s.sel.value = 'montelo'; s.st.on.montelo = false; s.ananeosePigi();
  assert.match(s.gM.innerHTML, /k2-elxi-eleuthero/);
  assert.match(s.x.minima, /^Μέτρηση: .* · Μοντέλο: κλειστό επίπεδο$/);
  assert.equal(s.st.on.montelo, false, 'το επίπεδο δεν άνοιξε μόνο του');
});

test('ΚΑΤ-ΕΛΞΗ-01 σελίδα: η επιλογή ζει μέσα στην ομάδα της Μέτρησης, κρυφή ώσπου να ανοίξει, native select με όνομα', () => {
  assert.match(SELIDA, /id="k2metrisi"[^>]*>Μέτρηση<\/button><span class="k2-pigi" id="k2pigi" hidden>Έλξη <select class="k-pedio" id="k2pigisel" aria-label="Έλξη από"/);
  assert.match(SELIDA, /\$\('#k2pigi'\)\.hidden = t !== 'metrisi';/);
  assert.match(SELIDA, /function layers\(\) \{\n[\s\S]*?K2\.epipedaAllaxan\(\);\n\}/);
});

// ---------- αποτύπωμα του στοιχείου 3D ----------
/** Ψεύτικο χαρακτηριστικό (όπως το BufferAttribute: count, getX/getY/getZ). */
const attr = (arr, size) => ({ count: arr.length / size, getX: i => arr[i * size], getY: i => arr[i * size + 1], getZ: i => arr[i * size + 2] });
/** Πρίσμα (κουτί) με κορυφές ανά τρίγωνο: πάνω όψη αριστερόστροφα από πάνω (κάθετο +Y), κάτω ανάποδα, πλευρές. */
function kouti([x0, y0, z0], [x1, y1, z1], fid, { anapoda = false } = {}) {
  const v = { a: [x0, y0, z0], b: [x1, y0, z0], c: [x1, y0, z1], d: [x0, y0, z1], e: [x0, y1, z0], f: [x1, y1, z0], g: [x1, y1, z1], h: [x0, y1, z1] };
  const tr = [
    ['h', 'g', 'f'], ['h', 'f', 'e'],   // πάνω: κάθετο +Y
    ['a', 'b', 'c'], ['a', 'c', 'd'],   // κάτω: κάθετο −Y
    ['a', 'e', 'f'], ['a', 'f', 'b'], ['d', 'c', 'g'], ['d', 'g', 'h'], ['a', 'd', 'h'], ['a', 'h', 'e'], ['b', 'f', 'g'], ['b', 'g', 'c'],
  ].map(t => (anapoda ? [...t].reverse() : t));
  const pos = tr.flatMap(t => t.flatMap(k => v[k]));
  return { pos, fid: new Array(pos.length / 3).fill(fid) };
}
const plegma = (...k) => ({ position: attr(k.flatMap(x => x.pos), 3), fid: attr(k.flatMap(x => x.fid), 1), index: null, matrix: null });

test('ΣΥΝΔ-ΟΨΕΩΝ αποτύπωμα: η πάνω όψη του στοιχείου (x = x, y = −z), μόνο τα ζητούμενα στοιχεία, ένα πέρασμα', () => {
  const m = plegma(kouti([0, 0, -3], [4, 3, -2.8], 7), kouti([10, 0, 0], [11, 3, 1], 8));
  const t = trigonaStoixeion([m], [7]);
  assert.deepEqual([...t.keys()], [7]);
  const a = apotypomaStoixeiou(t.get(7));
  assert.equal(a.pigi, 'geometria');
  const akmes = a.akmes.map(e => e.map(v => +v.toFixed(6) + 0));
  assert.equal(akmes.length, 4, 'μόνο το περίγραμμα, όχι η διαγώνιος');
  const xs = akmes.flatMap(e => [e[0], e[2]]), ys = akmes.flatMap(e => [e[1], e[3]]);
  assert.deepEqual([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], [0, 4, 2.8, 3]);
});

test('ΣΥΝΔ-ΟΨΕΩΝ αποτύπωμα: τοίχος σε σχήμα Γ → πραγματικό περίγραμμα (6 ακμές μετά τη συγχώνευση), όχι κουτί', () => {
  // δύο κουτιά του ΙΔΙΟΥ στοιχείου, κοινή ακμή στο x = 1 από z = −1 ως z = 0: η κοινή ακμή φεύγει
  const m = plegma(kouti([0, 0, -1], [1, 3, 0], 3), kouti([1, 0, -1], [4, 3, -0.8], 3), kouti([0, 0, -4], [1, 3, -1], 3));
  const a = apotypomaStoixeiou(trigonaStoixeion([m], [3]).get(3));
  assert.equal(a.pigi, 'geometria');
  // ολικό μήκος περιγράμματος του Γ: 4 + 0,2 + 3 + 3,8 + 1 + 4 = 16 (οι εσωτερικές ακμές δεν μετρούν)
  const L = a.akmes.reduce((s, e) => s + Math.hypot(e[2] - e[0], e[3] - e[1]), 0);
  assert.ok(Math.abs(L - 16) < 1e-6, `μήκος ${L}`);
  const s = svgApotypomaton([a]);
  assert.match(s.gemisma, /^M/); assert.match(s.akmes, /^M/);
});

test('ΣΥΝΔ-ΟΨΕΩΝ αποτύπωμα: ανάποδη φορά τριγώνων, πίνακας κόσμου, index, κατακόρυφο στοιχείο → κυρτό, χωρίς γεωμετρία → κουτί', () => {
  const ana = apotypomaStoixeiou(trigonaStoixeion([plegma(kouti([0, 0, -2], [2, 1, 0], 1, { anapoda: true }))], [1]).get(1));
  assert.equal(ana.pigi, 'geometria'); assert.equal(ana.akmes.length, 4);
  // μετατόπιση +5 στο x μέσω matrixWorld (κατά στήλη), με index
  const k = kouti([0, 0, -2], [2, 1, 0], 4), n = k.pos.length / 3;
  const m = { position: attr(k.pos, 3), fid: attr(k.fid, 1), index: { count: n, getX: i => i }, matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 0, 0, 1] };
  const xs = apotypomaStoixeiou(trigonaStoixeion([m], [4]).get(4)).akmes.flatMap(e => [e[0], e[2]]);
  assert.deepEqual([Math.min(...xs), Math.max(...xs)], [5, 7]);
  // κατακόρυφο τζάμι: μόνο πλευρικά τρίγωνα → κυρτό περίβλημα (λεπτό)
  const tz = { pos: [0, 0, 0, 2, 0, 0, 2, 2, 0, 0, 0, 0, 2, 2, 0, 0, 2, 0], fid: [9, 9, 9, 9, 9, 9] };
  const t = apotypomaStoixeiou(trigonaStoixeion([plegma(tz)], [9]).get(9));
  assert.equal(t.pigi, 'kyrto');
  assert.equal(apotypomaStoixeiou(undefined, [0, 0, -2, 1, 3, 0]).pigi, 'kouti');
  assert.deepEqual(apoKouti([0, 0, -2, 1, 3, 0]), [[0, 0], [1, 0], [1, 2], [0, 2]]);
  assert.equal(apotypomaStoixeiou(undefined, null), null);
  assert.equal(apoKouti([1, 2]), null);
});

test('ΣΥΝΔ-ΟΨΕΩΝ αποτύπωμα: όριο στοιχείων, άκυρα πλέγματα, περίγραμμα και κυρτό περίβλημα', () => {
  const ids = Array.from({ length: 500 }, (_, i) => i);
  const m = plegma(kouti([0, 0, 0], [1, 1, 1], 450), kouti([0, 0, 0], [1, 1, 1], 5));
  assert.deepEqual([...trigonaStoixeion([m, null, {}], ids).keys()], [5], `ως ${ORIO_STOIXEION} στοιχεία`);
  assert.equal(trigonaStoixeion([m], []).size, 0);
  assert.deepEqual(perigramma([[[0, 0], [1, 0], [2, 0]]]), [], 'εκφυλισμένο τρίγωνο');
  assert.deepEqual(kyrtoPerivlima([[0, 0], [2, 0], [1, 1], [2, 2], [0, 2], [1, 1]]), [[0, 0], [2, 0], [2, 2], [0, 2]]);
});

// ---------- θέματα στην κάτοψη ----------
const opsi = () => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    orthogonal_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 },
    clipping_planes: [], components: { visibility: { default_visibility: true, exceptions: [] } },
  },
});
const G1 = '2O2Fr$t4X7Zf8NOew3FLOH';
const neo = (x = {}) => themaDiorthosis({ titlos: 'Ρωγμή στο δάπεδο', stoixeia: [], opsi: opsi(), syggrafeas: 'Γιώργος', ypefthynos: 'Α',
  guid: '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', guidOpsis: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a', dimiourgia: '2026-12-21T10:00:00.000Z', ...x });

test('ΚΑΤ-ΕΡΓ-01 σημείο κάτοψης: έγκυρο / άκυρο, στο χιλιοστό, όροφος ως κείμενο', () => {
  assert.deepEqual(egkyroSimeioKatopsis({ x: 1.23456, y: -0.0001, orofos: 5 }), { x: 1.235, y: 0, orofos: '5' });
  assert.ok(Object.is(egkyroSimeioKatopsis({ x: -0.0001, y: 0, orofos: '5' }).x, 0));
  for (const s of [null, {}, { x: 1, y: 2 }, { x: 'a', y: 2, orofos: '5' }, { x: 1, y: Infinity, orofos: '5' }, { x: 2e6, y: 0, orofos: '5' }, { x: 1, y: 2, orofos: '' }, { x: 1, y: 2, orofos: 'x'.repeat(41) }]) {
    assert.equal(egkyroSimeioKatopsis(s), null, JSON.stringify(s));
  }
});

test('ΚΑΤ-ΕΡΓ-01 θέμα από την κάτοψη: περνά με σημείο και χωρίς στοιχείο· χωρίς σημείο και χωρίς στοιχείο όχι· άκυρο σημείο όχι', () => {
  assert.equal(neo(), null, 'όπως πριν: χωρίς στοιχείο και χωρίς σημείο δεν δείχνει πού');
  const t = neo({ katopsi: { x: 3.5, y: 7.25, orofos: '5' } });
  assert.ok(t);
  assert.deepEqual(t.katopsi, { x: 3.5, y: 7.25, orofos: '5' });
  assert.deepEqual(t.thema.stoixeia, []);
  assert.equal(neo({ katopsi: { x: 'α', y: 1, orofos: '5' }, stoixeia: [G1] }), null);
  const me = neo({ katopsi: { x: 1, y: 2, orofos: '5' }, stoixeia: [G1] });
  assert.deepEqual(me.thema.stoixeia, [G1]);
  // θέμα του 3D χωρίς σημείο: καμία νέα ιδιότητα (ίδιο αντικείμενο με πριν)
  assert.equal('katopsi' in neo({ stoixeia: [G1] }), false);
  // ίδια εγγραφή της βάσης (json, katastasi, ypefthynos, uid): το σημείο ζει μέσα στο json και γυρίζει πίσω
  const e = eggrafiApoThema(t, 'uid-1');
  assert.deepEqual(Object.keys(e).sort(), ['json', 'katastasi', 'uid', 'ypefthynos']);
  assert.deepEqual(themaApoEggrafi(t.thema.guid, e).katopsi, { x: 3.5, y: 7.25, orofos: '5' });
  assert.deepEqual(egkyroThema3d(JSON.parse(JSON.stringify(t))), t);
  // BCF: εξάγεται και χωρίς στοιχεία
  assert.ok(Object.keys(arxeiaThematos(t)).length >= 2);
});

test('ΚΑΤ-ΕΡΓ-01 καρφίτσες κάτοψης: σημείο του θέματος, αλλιώς τα στοιχεία του, μόνο ο όροφος, χρώματα του 3D', () => {
  const a = neo({ katopsi: { x: 1, y: 2, orofos: '5' } });
  const b = neo({ guid: '11111111-2222-4333-8444-555555555555', stoixeia: [G1] });
  const c = neo({ guid: '21111111-2222-4333-8444-555555555555', katopsi: { x: 0, y: 0, orofos: '3' } });
  assert.deepEqual(karfitsesKatopsis([a, b, c], 5).map(p => [p.guid, p.apo]), [[a.thema.guid, 'katopsi']], 'χωρίς θέση στοιχείων: καμία μαντεψιά');
  const thesi = x => (x.thema.stoixeia.includes(G1) ? { ...kentroKoution([[0, 0, -4, 2, 3, -2]]), orofos: 5 } : null);
  const k = karfitsesKatopsis([a, b, c, null, { thema: { guid: 'x', katastasi: '???' } }], '5', { thesiStoixeion: thesi });
  assert.deepEqual(k.map(p => [p.apo, p.x, p.y]), [['katopsi', 1, 2], ['stoixeia', 1, 3]]);
  assert.equal(k[0].xroma, XROMATA_KATASTASIS['Ανοιχτό']);
  const s = svgKarfitson(k, 0.02);
  assert.equal((s.match(/class="k2-karfitsa"/g) || []).length, 2);
  assert.match(s, /translate\(1 -2\)/);
  assert.match(s, /aria-label="Θέμα: Ρωγμή στο δάπεδο · Ανοιχτό"/);
  assert.match(s, /data-k2s="1" transform="scale\(0.02\)"/);
  assert.equal(svgKarfitson(k, 0), '');
  assert.match(svgKarfitson([{ ...k[0], titlos: '<b>"&' }], 1), /&lt;b&gt;&quot;&amp;/);
  assert.equal(kentroKoution([]), null);
});

test('ΘΕΜ-BCF καρφίτσες κάτοψης: «Κλειστό» κρυφά από προεπιλογή (κοινό φίλτρο), «Προς έλεγχο» με δαχτυλίδι', async () => {
  const { filtroThematon } = await import('../../public/v3/filtro_thematon.js');
  const me = (g, katastasi) => { const t = neo({ guid: g, katopsi: { x: 1, y: 2, orofos: '5' } }); return { ...t, thema: { ...t.thema, katastasi } }; };
  const l = [me('a1111111-2222-4333-8444-555555555555', 'Ανοιχτό'), me('b1111111-2222-4333-8444-555555555555', 'Προς έλεγχο'), me('c1111111-2222-4333-8444-555555555555', 'Κλειστό')];
  assert.deepEqual(karfitsesKatopsis(l, '5').map(p => p.katastasi), ['Ανοιχτό', 'Προς έλεγχο']);
  filtroThematon.orise({ emfanisiKleiston: true });
  try { assert.deepEqual(karfitsesKatopsis(l, '5').map(p => p.katastasi), ['Ανοιχτό', 'Προς έλεγχο', 'Κλειστό']); } finally { filtroThematon.epanafora(); }
  assert.deepEqual(karfitsesKatopsis(l, '5', { katastaseis: ['Κλειστό'] }).map(p => p.katastasi), ['Κλειστό'], 'ρητό φίλτρο');
  assert.deepEqual(karfitsesKatopsis(l, '5', { katastaseis: null }).length, 3, 'null = όλες');
  const s = svgKarfitson(karfitsesKatopsis(l, '5'), 1);
  assert.equal((s.match(/class="k2-elegxos"/g) || []).length, 1, 'δαχτυλίδι μόνο στην «Προς έλεγχο»');
  assert.equal((s.match(/class="k2-karfitsa"/g) || []).length, 2, 'η κλάση της καρφίτσας μένει ίδια (η σελίδα τη χρησιμοποιεί)');
});

// ---------- γρήγορο θέμα: κουμπί «+ Θέμα» και μενού δεξιού κλικ ----------

test('ΚΑΤ-ΕΡΓ-01 «+ Θέμα»: κουτί της επιλογής 3D στην οθόνη (8 γωνίες), πίσω από την κάμερα → null', () => {
  // ορθογραφική κάμερα που κοιτά από πάνω (−Y), ορατό x ∈ [−10, 10], z ∈ [−10, 10]· view = μοναδιαίος με περιστροφή
  const view = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, -20, 1];   // y → −z (βάθος), z → y
  const proj = [0.1, 0, 0, 0, 0, 0.1, 0, 0, 0, 0, -0.02, 0, 0, 0, -1, 1];
  const r = koutiOthonis([0, 0, 0, 5, 3, 5], view, proj, { left: 100, top: 50, width: 200, height: 200 });
  assert.deepEqual([r.left, r.right].map(Math.round), [200, 250]);
  assert.ok(r.bottom > r.top);
  const prooptiki = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, -0.2, 0];
  assert.equal(koutiOthonis([0, 0, 5, 1, 1, 6], [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], prooptiki, { left: 0, top: 0, width: 10, height: 10 }), null, 'όλο πίσω από την κάμερα');
  assert.equal(koutiOthonis(null, view, proj, { left: 0, top: 0, width: 1, height: 1 }), null);
});

test('ΚΑΤ-ΕΡΓ-01 «+ Θέμα»: πάνω δεξιά από την επιλογή, μέσα στην όψη, αλλάζει μεριά στις άκρες, όλη έξω → null', () => {
  const orio = { left: 0, top: 0, right: 800, bottom: 600 }, m = { w: 70, h: 26 };
  assert.deepEqual(thesiKoumpiou({ left: 100, top: 100, right: 200, bottom: 180 }, m, orio), { left: 200 + KENO, top: 100 - 26 - KENO });
  assert.deepEqual(thesiKoumpiou({ left: 700, top: 5, right: 790, bottom: 60 }, m, orio), { left: 700 - 70 - KENO, top: 60 + KENO });
  assert.equal(thesiKoumpiou({ left: 900, top: 10, right: 950, bottom: 20 }, m, orio), null);
  assert.equal(thesiKoumpiou(null, m, orio), null);
  assert.deepEqual(enosiOrthogonion([{ left: 1, top: 2, right: 3, bottom: 4 }, { left: 0, top: 5, right: 9, bottom: 6 }, null]), { left: 0, top: 2, right: 9, bottom: 6 });
  assert.equal(enosiOrthogonion([]), null);
});

test('ΚΑΤ-ΕΡΓ-01 μενού δεξιού κλικ: μέσα στο παράθυρο, «Νέο θέμα» ανενεργό χωρίς στόχο, βέλη μόνο στα ενεργά, σύρσιμο ≠ κλικ', () => {
  assert.deepEqual(thesiMenou({ x: 10, y: 10 }, { w: 100, h: 60 }, { vw: 800, vh: 600 }), { left: 10, top: 10 });
  assert.deepEqual(thesiMenou({ x: 790, y: 590 }, { w: 100, h: 60 }, { vw: 800, vh: 600 }), { left: 690, top: 530 });
  const me = stoixeiaMenou({ stoxos: true }), xoris = stoixeiaMenou({ stoxos: false });
  assert.deepEqual(me.map(x => [x.id, x.energo]), [['neo-thema', true], ['estiasi', true]]);
  assert.deepEqual(xoris.map(x => [x.id, x.energo]), [['neo-thema', false], ['estiasi', true]]);
  assert.equal(epomenoEnergo(me, 0, 1), 1);
  assert.equal(epomenoEnergo(me, 1, 1), 0, 'κυκλικά');
  assert.equal(epomenoEnergo(xoris, 1, 1), 1, 'προσπερνά το ανενεργό');
  assert.equal(epomenoEnergo(xoris, -1, 1), 1);
  assert.equal(epomenoEnergo([{ energo: false }], 0, 1), -1);
  assert.equal(epomenoEnergo([], 0, 1), -1);
  assert.equal(syrsimoDexiou({ x: 0, y: 0 }, { x: 3, y: 3 }), false);
  assert.equal(syrsimoDexiou({ x: 0, y: 0 }, { x: 30, y: 0 }), true);
  assert.equal(syrsimoDexiou(null, { x: 30, y: 0 }), false);
});

// ---------- υπαγόρευση στη φόρμα θέματος ----------
test('ΚΑΤ-ΕΡΓ-01 υπαγόρευση: το κείμενο μπαίνει στον δρομέα, με κενά όπου χρειάζεται, ως το όριο του πεδίου', async () => {
  const { valeStoDromea } = await import('../../public/v3/foni.js');
  assert.deepEqual(valeStoDromea('', 'μετακίνησε το φρεάτιο', ''), { keimeno: 'μετακίνησε το φρεάτιο', thesi: 21 });
  assert.deepEqual(valeStoDromea('Τοίχος', ' σπασμένος ', ''), { keimeno: 'Τοίχος σπασμένος', thesi: 16 });
  assert.deepEqual(valeStoDromea('Α ', 'Β', 'Γ'), { keimeno: 'Α Β Γ', thesi: 3 });
  assert.deepEqual(valeStoDromea('Α', 'Β', ' Γ'), { keimeno: 'Α Β Γ', thesi: 3 });
  assert.deepEqual(valeStoDromea('Α', '', 'Γ'), { keimeno: 'ΑΓ', thesi: 1 });
  assert.equal(valeStoDromea('ααα', 'βββ', '', 5).keimeno, 'ααα β');
  assert.ok(valeStoDromea('ααα', 'βββ', '', 5).thesi <= 5);
});
