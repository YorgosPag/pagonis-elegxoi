// ΣΥΝΔ-ΟΨΕΩΝ: αμφίδρομη επιλογή κάτοψη ↔ 3D στη διπλή προβολή (syndesi_opseon.js) και ΚΟΙΝΗ υπόδειξη (tooltip) 2D / 3D
// (ypodeixi.js). Καθαρή λογική, χωρίς browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as S from '../../public/v3/syndesi_opseon.js';
import { thesiYpodeixis, valeStylYpodeixis, ypodeixi, CSS_YPODEIXIS, KLASI_YPODEIXIS } from '../../public/v3/ypodeixi.js';

const tetragono = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// κάτοψη: διαμέρισμα 0..10 × 0..8 (κάτω), δύο δωμάτια πάνω του (σειρά σχεδίασης = πάνω), αυλή με τρύπα
const PERIOXES = [
  { k: 'diam', i: 0, p: tetragono(0, 0, 10, 8) },
  { k: 'xoroi', i: 0, p: tetragono(0, 0, 5, 8) },
  { k: 'xoroi', i: 1, p: tetragono(5, 0, 10, 8) },
  { k: 'avli', i: 0, p: tetragono(20, 0, 30, 10), h: [tetragono(24, 4, 26, 6)] },
];
// bb του 3D (Y πάνω, z = −y της κάτοψης)
const bb = (x0, y0, x1, y1, z0 = 0, z1 = 3) => [x0, z0, -y1, x1, z1, -y0];

test('σημείο σε πολύγωνο και σε περιοχή με τρύπα (evenodd, όπως το SVG)', () => {
  assert.equal(S.mesaSePolygono(1, 1, tetragono(0, 0, 2, 2)), true);
  assert.equal(S.mesaSePolygono(3, 1, tetragono(0, 0, 2, 2)), false);
  assert.equal(S.mesaSePolygono(1, 1, null), false);
  assert.equal(S.mesaSePerioxi(21, 1, PERIOXES[3]), true);
  assert.equal(S.mesaSePerioxi(25, 5, PERIOXES[3]), false, 'μέσα στην τρύπα');
  assert.equal(S.emvado(tetragono(0, 0, 4, 3)), 12);
});

test('αποτύπωμα: bb του 3D → ορθογώνιο κάτοψης (y = −z), ποτέ −0', () => {
  assert.deepEqual(S.apotypoma(bb(1, 2, 3, 4)), { x0: 1, y0: 2, x1: 3, y1: 4 });
  assert.ok(!Object.is(S.apotypoma([0, 0, 0, 1, 1, 0]).y0, -0));
  assert.equal(S.apotypoma([1, 2, 3]), null);
  assert.equal(S.apotypoma([5, 0, 0, 1, 1, 1]), null, 'min > max');
});

test('επικάλυψη περιοχής με ορθογώνιο (με τρύπα)', () => {
  assert.equal(S.epikalypsi(PERIOXES[0], { x0: 8, y0: 6, x1: 12, y1: 10 }), 4);
  assert.equal(S.epikalypsi(PERIOXES[0], { x0: 11, y0: 0, x1: 12, y1: 1 }), 0);
  assert.equal(S.epikalypsi(PERIOXES[3], { x0: 20, y0: 0, x1: 30, y1: 10 }), 96);
});

test('3D → κάτοψη: το σημείο του κλικ πιάνει την ΠΑΝΩ περιοχή (ό,τι θα έπιανε κλικ στην κάτοψη)', () => {
  assert.equal(S.perioxiGiaStoixeio({ simeio: { x: 7, y: 2 }, bb: bb(6, 1, 8, 3) }, PERIOXES), 2);
  assert.equal(S.perioxiGiaStoixeio({ simeio: { x: 2, y: 2 }, bb: bb(6, 1, 8, 3) }, PERIOXES), 1, 'το σημείο κερδίζει το κέντρο');
});

test('3D → κάτοψη: χωρίς κλικ (δέντρο, θέμα) το κέντρο του αποτυπώματος', () => {
  assert.equal(S.perioxiGiaStoixeio({ simeio: null, bb: bb(1, 1, 3, 3) }, PERIOXES), 1);
  assert.equal(S.perioxiGiaStoixeio({ bb: bb(23, 4.5, 26.6, 5.5) }, PERIOXES), 3, 'κέντρο στην τρύπα → επικάλυψη με την αυλή');
  assert.equal(S.perioxiGiaStoixeio({ bb: bb(24.5, 4.5, 25.5, 5.5) }, PERIOXES), -1, 'ολόκληρο μέσα στην τρύπα: καμία περιοχή');
});

test('3D → κάτοψη: κέντρο έξω από κάθε περιοχή → η μεγαλύτερη επικάλυψη· τίποτα κοντά → −1', () => {
  // τοίχος από 9 ως 12 (κέντρο 10.5, έξω): ακουμπά το δεξί δωμάτιο και το διαμέρισμα· ίση επικάλυψη → το πάνω
  assert.equal(S.perioxiGiaStoixeio({ bb: bb(9, 3, 12, 4) }, PERIOXES), 2);
  assert.equal(S.perioxiGiaStoixeio({ bb: bb(50, 50, 51, 51) }, PERIOXES), -1);
  assert.equal(S.perioxiGiaStoixeio({ bb: null, simeio: null }, PERIOXES), -1);
  assert.equal(S.perioxiGiaStoixeio({ simeio: { x: 1, y: 1 } }, []), -1);
  assert.equal(S.perioxiGiaStoixeio(null, PERIOXES), -1);
});

test('πολλαπλή επιλογή: μοναδικές περιοχές, πρώτη του τρέχοντος, με όριο', () => {
  const st = [{ bb: bb(6, 1, 8, 3) }, { bb: bb(1, 1, 2, 2) }, { bb: bb(7, 5, 8, 6) }, { bb: bb(90, 90, 91, 91) }];
  assert.deepEqual(S.perioxesGiaEpilogi(st, PERIOXES), [2, 1]);
  assert.deepEqual(S.perioxesGiaEpilogi(st, PERIOXES, 1), [2]);
  assert.deepEqual(S.perioxesGiaEpilogi([{ bb: bb(90, 90, 91, 91) }, { bb: bb(1, 1, 2, 2) }], PERIOXES), [1]);
  assert.deepEqual(S.perioxesGiaEpilogi(null, PERIOXES), []);
  assert.equal(S.ORIO_POLLON, 200);
});

test('3D-ΟΡΟΦ-05 όροφοι κάτοψης ↔ 3D: ίδιο id ως κείμενο, και προς τις δύο κατευθύνσεις, ή null', () => {
  const a = S.antistoixiaOrofon([0, 1, 2, 3], ['-1', '0', '1', '2']);
  assert.deepEqual([a.se3d(2), a.se3d('2'), a.se3d(0), a.se3d(3), a.se3d(null)], ['2', '2', '0', null, null]);
  assert.deepEqual([a.seKatopsi('2'), a.seKatopsi(0), a.seKatopsi('-1'), a.seKatopsi(null)], [2, 0, null, null]);
  assert.equal(S.antistoixiaOrofon(null, null).se3d(1), null);
});

test('3D-ΟΡΟΦ-05 στέγη: ο τελευταίος όροφος της κάτοψης, όποιος κι αν είναι ο αριθμός του', () => {
  for (const [katopsi, d3, stegi] of [
    [[-1, 0, 1, 2, 3], ['-1', 'ed', '0', '1', '2', 'st', 'hm'], 3],
    [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'st'], 10],
    [[3, 2, 1, 0], ['0', '1', '2', 'st'], 3],   // η σειρά της λίστας δεν μετρά
  ]) {
    const a = S.antistoixiaOrofon(katopsi, d3);
    assert.equal(a.se3d(stegi), 'st');
    assert.equal(a.seKatopsi('st'), stegi);
    for (const f of katopsi) if (f !== stegi) assert.equal(a.se3d(f), String(f));
    assert.deepEqual([a.seKatopsi('ed'), a.seKatopsi('hm')], [null, null], 'τα πακέτα δεν είναι όροφοι της κάτοψης');
  }
});

test('3D-ΟΡΟΦ-05 χωρίς βέβαιο ταίρι δεν μαντεύει', () => {
  // η κάτοψη δεν έχει στέγη, και από το 3D λείπει ένας ενδιάμεσος όροφος: ο ενδιάμεσος δεν γίνεται στέγη
  const a = S.antistoixiaOrofon([0, 1, 2], ['0', '2', 'st']);
  assert.deepEqual([a.se3d(1), a.seKatopsi('st')], [null, null]);
  // δύο όροφοι πάνω από το 3D: μόνο ο τελευταίος είναι η στέγη
  const b = S.antistoixiaOrofon([0, 1, 2, 3], ['0', '1', 'st']);
  assert.deepEqual([b.se3d(2), b.se3d(3)], [null, 'st']);
  // 3D χωρίς στέγη
  assert.equal(S.antistoixiaOrofon([0, 1, 2], ['0', '1']).se3d(2), null);
  // η κάτοψη τη λέει ήδη με το ίδιο όνομα
  const c = S.antistoixiaOrofon([0, 1, 'st'], ['0', '1', 'st']);
  assert.deepEqual([c.se3d('st'), c.se3d(1), c.seKatopsi('st')], ['st', '1', 'st']);
});

test('3D-ΟΡΟΦ-05 ένδειξη ορόφου: κενή όταν οι δύο όψεις δείχνουν τον ίδιο όροφο, αλλιώς το λέει', () => {
  const a = S.antistoixiaOrofon([0, 1, 2], ['0', '1', 'ed']);
  assert.equal(S.minimaOrofon(a, 1, '1', 'Α'), '');
  assert.match(S.minimaOrofon(a, 2, '0', 'ΔΩΜΑ'), /«ΔΩΜΑ» δεν υπάρχει στο 3D/);
  assert.match(S.minimaOrofon(a, 1, 'ed', 'Α'), /δεν έχει κάτοψη.*«Α»/);
  assert.equal(S.minimaOrofon(S.antistoixiaOrofon([0, 1, 2], ['0', '1', 'st']), 2, 'st', 'Γ'), '');
});

test('όροφος 3D → όροφος κάτοψης (ίδιο id ως κείμενο), ή null', () => {
  assert.equal(S.orofosKatopsis('2', [0, 1, 2, 3]), 2);
  assert.equal(S.orofosKatopsis(0, [0, 1]), 0);
  assert.equal(S.orofosKatopsis('9', [0, 1]), null);
  assert.equal(S.orofosKatopsis(null, [0]), null);
});

test('μετακίνηση κάτοψης: τίποτα αν φαίνεται· ίδιο ζουμ με κέντρο· ζουμ έξω αν δεν χωρά (ίδια αναλογία)', () => {
  const vb = [0, -10, 20, 10];
  assert.equal(S.metakinisiOpsis(vb, { x: 2, y: -8, width: 3, height: 3 }), null);
  assert.deepEqual(S.metakinisiOpsis(vb, { x: 40, y: -8, width: 2, height: 2 }), [31, -12, 20, 10]);
  const z = S.metakinisiOpsis(vb, { x: 40, y: -8, width: 30, height: 2 });
  assert.equal(z[2] / z[3], 2, 'ίδια αναλογία');
  assert.ok(z[0] <= 40 - 3 && z[0] + z[2] >= 70 + 3, 'χωρά με περιθώριο');
  assert.equal(S.metakinisiOpsis(null, { x: 0, y: 0, width: 1, height: 1 }), null);
  assert.equal(S.metakinisiOpsis(vb, null), null);
});

test('ένωση κουτιών', () => {
  assert.deepEqual(S.enosiKoution([[0, 0, 0, 1, 1, 1], [2, -1, 0, 3, 0, 5], 'x']), [0, -1, 0, 3, 1, 5]);
  assert.equal(S.enosiKoution([]), null);
});

// ορθογραφική κάμερα στο (0, 10, 0) που κοιτά κάτω: view = αντίστροφο, proj = ορθογραφική ±10
function kamera() {
  // κάμερα: θέση (0,10,0), κοιτά −Y, πάνω = −Z. view: x' = x, y' = −z, z' = y − 10
  const view = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, -10, 1];
  const n = 0.1, f = 100, s = 10;
  const proj = [1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
  return { view, proj };
}

test('2D → 3D: φαίνεται το στοιχείο; (κέντρο μέσα στο πλαίσιο της κάμερας)', () => {
  const { view, proj } = kamera();
  assert.equal(S.fainetaiSto3d([-1, 0, -1, 1, 1, 1], view, proj), true);
  assert.equal(S.fainetaiSto3d([30, 0, 0, 31, 1, 1], view, proj), false, 'έξω δεξιά');
  assert.equal(S.fainetaiSto3d([0, 0, 30, 1, 1, 31], view, proj), false, 'έξω κάτω');
  assert.equal(S.fainetaiSto3d([0, 0, 0, 1, 1, 1], new Float32Array(view), new Float32Array(proj)), true, 'Float32Array (Matrix4.elements)');
  assert.equal(S.fainetaiSto3d(null, view, proj), true, 'χωρίς δεδομένα: καμία κίνηση');
  assert.equal(S.fainetaiSto3d([0, 0, 0, 1, 1, 1], null, proj), true);
  assert.deepEqual(S.seNdc([0, 0, 0], view, proj).x, 0);
});

test('index.js εξάγει syndesiOpseon και την υπόδειξη', () => {
  const k = readFileSync(new URL('../../public/v3/index.js', import.meta.url), 'utf8');
  assert.match(k, /export \* as syndesiOpseon from '\.\/syndesi_opseon\.js'/);
  assert.match(k, /export \{[^}]*\bypodeixi\b[^}]*\bvaleStylYpodeixis\b[^}]*\} from '\.\/ypodeixi\.js'/);
});

test('υπόδειξη: σκούρο φόντο (tokens του koino.css), λευκά, ως 280px με αναδίπλωση, δεν πιάνει τον δείκτη', () => {
  assert.match(CSS_YPODEIXIS, new RegExp(`^\\.${KLASI_YPODEIXIS}\\{`));
  for (const s of ['background:var(--sea)', 'color:var(--on-sea)', 'var(--fs-xs)/', 'max-width:min(280px', 'white-space:normal', 'pointer-events:none', 'position:fixed'])
    assert.ok(CSS_YPODEIXIS.includes(s), s);
  assert.ok(!/nowrap/.test(CSS_YPODEIXIS));
});

test('υπόδειξη: θέση κάτω δεξιά, από την άλλη μεριά στην άκρη, πάντα μέσα στο παράθυρο', () => {
  const P = { vw: 1000, vh: 600 }, W = { w: 200, h: 20 };
  assert.deepEqual(thesiYpodeixis({ x: 100, y: 100 }, W, P), { left: 114, top: 118 });
  assert.deepEqual(thesiYpodeixis({ x: 950, y: 100 }, W, P), { left: 736, top: 118 }, 'αριστερά του δείκτη');
  const k = thesiYpodeixis({ x: 100, y: 590 }, W, P);
  assert.ok(k.top + 20 <= 596 && k.top + 20 < 590, `πάνω από τον δείκτη: ${k.top}`);
  const m = thesiYpodeixis({ x: 5, y: 5 }, { w: 2000, h: 20 }, P);
  assert.equal(m.left, 4, 'μεγαλύτερη από το παράθυρο: από την άκρη');
  assert.deepEqual(thesiYpodeixis({ x: 100, y: 100 }, W, P, { dy: 40 }), { left: 114, top: 140 });
});

test('υπόδειξη: ένα <style> ανά έγγραφο, στοιχείο με την κοινή κλάση', () => {
  const stoixeio = tag => {
    const e = { tagName: tag, attrs: {}, paidia: [], hidden: false, style: {}, className: '', textContent: '', id: '' };
    e.setAttribute = (k, v) => { e.attrs[k] = v; };
    e.append = x => { e.paidia.push(x); x.goneas = e; };
    e.remove = () => { if (e.goneas) e.goneas.paidia.splice(e.goneas.paidia.indexOf(e), 1); };
    e.querySelector = sel => e.paidia.find(x => sel === `style#${x.id}`) || null;
    e.getBoundingClientRect = () => ({ width: 100, height: 18 });
    return e;
  };
  const doc = { createElement: stoixeio, head: stoixeio('head'), body: stoixeio('body'), documentElement: { clientWidth: 800, clientHeight: 600 } };
  assert.equal(valeStylYpodeixis(doc), true);
  assert.equal(valeStylYpodeixis(doc), true);
  assert.equal(doc.head.paidia.length, 1, 'μία φορά');
  const y = ypodeixi(doc, { klaseis: 'v3-perasma-info' });
  assert.equal(y.stoixeio.className, `${KLASI_YPODEIXIS} v3-perasma-info`);
  assert.equal(y.stoixeio.attrs.role, 'tooltip');
  assert.equal(y.stoixeio.hidden, true);
  y.deixe('Κολώνα Κ1 · ΦΕΡΩΝ · 1ος', 100, 100);
  assert.equal(y.stoixeio.hidden, false);
  assert.equal(y.stoixeio.textContent, 'Κολώνα Κ1 · ΦΕΡΩΝ · 1ος');
  assert.deepEqual([y.stoixeio.style.left, y.stoixeio.style.top], ['114px', '118px']);
  y.deixe('', 0, 0); assert.equal(y.stoixeio.hidden, true);
  y.katastrofi(); assert.equal(doc.body.paidia.length, 0);
  assert.equal(ypodeixi(null), null);
});

test('perasma.js: οι ετικέτες του 3D με την κοινή υπόδειξη, χωρίς δικό τους στυλ', () => {
  const k = readFileSync(new URL('../../public/v3/perasma.js', import.meta.url), 'utf8');
  assert.match(k, /from '\.\/ypodeixi\.js'/);
  assert.ok(!/rgba\(20,32,44/.test(k) && !/whiteSpace/.test(k), 'κανένα δεύτερο αντίγραφο του στυλ');
});
