// ΤΟΜ-01 — τομές: τιμή σε μέτρα, πληκτρολόγηση, αναστροφή, όψη που μεταφέρεται (BCF 3.0), γραμμή τομής για την κάτοψη.
// Τα ΙΔΙΑ τα modules του πακέτου στη node (v3_three.mjs). Η σελίδα (πεδία, πλήκτρα, SVG) ελέγχεται στο selida_tomes.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const L = await import('../../public/v3/logiki.js');
const { tomes } = await import('../../public/v3/tomes.js');
const { opseis } = await import('../../public/v3/opseis.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const { KatastasiStoixeion, KANALI } = await import('../../public/v3/ylika.js');
const { kameres, valeAnalogia, kameraBcf } = await import('../../public/v3/kamera.js');

class Canvas extends EventTarget {
  style = {}; clientWidth = 800; clientHeight = 600;
  ownerDocument = { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => {} }) }) };
  getRootNode() { return this; }
  setPointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; }
}

/** Δύο όροφοι με όρια που ΔΕΝ πέφτουν σε εκατοστό (x −5,137..5,004 · κάτοψη y 0..10,25 → z −10,25..0), στάθμες 0,00 και 3,10. */
function neoCtx(r = undefined) {
  const euretirio = { orofoi: [0, 1].map(i => ({ id: String(i + 1), stathmes: { L: i * 3.1, tomi: i * 3.1 + 1 }, bbox: [-5.137, i * 3.1, -10.25, 5.004, i * 3.1 + 3.1, 0] })) };
  const kam = kameres(), camera = kam.orthografiki; valeAnalogia(kam, 4 / 3);
  camera.position.set(20, 20, 20); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
  const gegonota = [];
  const ctx = {
    THREE, canvas: new Canvas(), camera, kameres: kam, scene: new THREE.Scene(), renderer: { clippingPlanes: [] },
    signal: new AbortController().signal, ev: { emit: (t, d) => gegonota.push([t, d]) }, SEIRA: ['1', '2'], r,
    flo: id => euretirio.orofoi.find(o => o.id === String(id)),
    FL: new Map(), orofos: '1', leitourgia: 'upto',
    metaSxediasi: [], anaFortosi: [], zitaSxediasi() {}, ndc: () => new THREE.Vector2(), aktina: () => [],
    gemisma: { kommena() {} },
    oratoi() { return this.leitourgia === 'one' ? [this.orofos] : this.leitourgia === 'all' ? ['1', '2'] : this.SEIRA.filter(id => +id <= +this.orofos); },
    oria(ids = this.oratoi()) { const b = new THREE.Box3(); for (const i of ids) { const o = this.flo(i); b.union(new THREE.Box3(new THREE.Vector3(...o.bbox.slice(0, 3)), new THREE.Vector3(...o.bbox.slice(3)))); } return b; },
    xromata: () => ({ melani: '#111111', fonto: '#ffffff' }),
  };
  ctx.tomes = tomes(ctx);
  return { ctx, t: ctx.tomes.api, gegonota };
}
/** Το επίπεδο όπως το βλέπει η κάρτα γραφικών: σημείο πάνω του και η πλευρά που ΜΕΝΕΙ. */
const epipedo = (ctx, i = 0) => { const p = ctx.renderer.clippingPlanes[i]; return { simeio: p.coplanarPoint(new THREE.Vector3()), menei: p.normal.toArray().map(v => v || 0) }; };
const MM = 1e-3;

test('ΤΟΜ-01 μορφή και ανάγνωση: δύο δεκαδικά, κόμμα, πρόσημο στάθμης, «−» τυπογραφικό, σκουπίδια → null', () => {
  assert.deepEqual([L.morfiStathmis(1.2), L.morfiStathmis(-0.35), L.morfiStathmis(0), L.morfiStathmis(-0.001)], ['+1,20', '−0,35', '±0,00', '±0,00']);
  assert.deepEqual([L.morfiMetron(3.254), L.morfiMetron(-5.13), L.morfiMetron(-0.001)], ['3,25', '−5,13', '0,00']);
  assert.deepEqual(['1,20', '+1.2', '−0,35', '-0,35 μ.', '±0,00', ' 3 ', '.5'].map(L.diavaseMetra), [1.2, 1.2, -0.35, -0.35, 0, 3, 0.5]);
  assert.deepEqual(['', 'abc', '1,2,3', '1e3', '--1', null, '1,20μμ'].map(L.diavaseMetra), [null, null, null, null, null, null, null]);
  for (const v of [1.2, -0.35, 0, 12.07]) assert.equal(L.diavaseMetra(L.morfiStathmis(v)), v, 'ό,τι γράφει το πεδίο, το ξαναδιαβάζει');
});

test('ΤΟΜ-01 βήμα με τα βέλη: ±0,01 και ±0,10, πάντα σε ολόκληρο εκατοστό, χωρίς σφάλμα κινητής υποδιαστολής', () => {
  assert.deepEqual([L.vimaMetron(1.2, 0.01), L.vimaMetron(1.2, -0.01), L.vimaMetron(1.2, 0.1), L.vimaMetron(1.2, -0.1)], [1.21, 1.19, 1.3, 1.1]);
  assert.equal(L.vimaMetron(0.1 + 0.2, 0.01), 0.31);
  assert.equal(L.vimaMetron(1.2037, 0.01), 1.21, 'από τιμή εκτός εκατοστού: πρώτα στο εκατοστό');
  assert.ok(Object.is(L.vimaMetron(0.01, -0.01), 0), 'όχι −0');
  let v = 0; for (let i = 0; i < 1000; i++) v = L.vimaMetron(v, 0.01);
  assert.equal(v, 10);
});

test('ΤΟΜ-01 όρια: εκτός ορίων → μήνυμα με τα όρια, ΟΧΙ αποκοπή· μισό χιλιοστό ανοχή στο ίδιο το όριο', () => {
  assert.deepEqual(L.elegxosOrion(1.2, 0, 3), { ok: true, timi: 1.2 });
  const e = L.elegxosOrion(3.5, 0, 3.1);
  assert.equal(e.ok, false);
  assert.match(e.minima, /Εκτός ορίων: 3,50 μ\..*από 0,00 έως 3,10 μ\./);
  assert.match(L.elegxosOrion(-1, 0, 3.1, L.morfiStathmis).minima, /−1,00 μ\..*από ±0,00 έως \+3,10/);
  assert.equal(L.elegxosOrion(null, 0, 3).ok, false);
  assert.match(L.elegxosOrion(NaN, 0, 3).minima, /Γράψε αριθμό/);
  assert.deepEqual(L.elegxosOrion(3.25, 0, 3.2496), { ok: true, timi: 3.2496 }, 'το «3,25» που βγήκε από όριο 3,2496 δεν είναι εκτός');
  assert.equal(L.elegxosOrion(3.26, 0, 3.2496).ok, false);
});

test('ΤΟΜ-01 κούμπωμα στο εκατοστό μέσα στα όρια: στα άκρα στρογγυλεύει προς τα μέσα', () => {
  assert.equal(L.stoEkatosto(1.2037, 0, 3), 1.2);
  assert.equal(L.stoEkatosto(-5.137, -5.137, 5.004), -5.13);
  assert.equal(L.stoEkatosto(5.004, -5.137, 5.004), 5);
  assert.equal(L.stoEkatosto(9, 0, 3.1), 3.1);
  assert.equal(L.stoEkatosto(0.5, 1.001, 1.004), 1.001, 'διάστημα χωρίς ολόκληρο εκατοστό: το ίδιο το όριο');
});

test('ΤΟΜ-01 γράμματα τομών (ISO 128-3): κεφαλαία, χωρίς Ι και Ο, το πρώτο ελεύθερο· ίδια τομή = ίδιο γράμμα', () => {
  assert.ok(!L.GRAMMATA_TOMON.includes('Ι') && !L.GRAMMATA_TOMON.includes('Ο'));
  assert.equal(L.epomenoGramma([]), 'Α');
  assert.equal(L.epomenoGramma(['Α', 'Γ']), 'Β');
  assert.equal(L.epomenoGramma([...L.GRAMMATA_TOMON]), 'Α1');
  assert.equal(L.onomaTomis('Β'), 'Β-Β');
  const ap = [{ gramma: 'Α', katheti: 'x', anapodi: false, metra: 1.2 }, { gramma: 'Β', katheti: 'y', anapodi: true, metra: 3 }];
  assert.equal(L.grammaTomis({ katheti: 'x', anapodi: false, metra: 1.2005 }, ap), 'Α', 'μέσα στο 1 mm');
  assert.equal(L.grammaTomis({ katheti: 'x', anapodi: false, metra: 1.21 }, ap), 'Γ');
  assert.equal(L.grammaTomis({ katheti: 'x', anapodi: true, metra: 1.2 }, ap), 'Γ', 'άλλη πλευρά = άλλη τομή');
  assert.equal(L.grammaTomis({ katheti: 'y', anapodi: true, metra: 3 }, ap), 'Β');
  assert.equal(L.protasiOnomatos({ katheti: 'x', metra: 3.25 }, 'Α'), 'Τομή Α-Α @ x 3,25');
  assert.equal(L.protasiOnomatos({ katheti: null, orizontia: true, ypsos: 1.2 }, null), 'Οριζόντια τομή @ +1,20');
  assert.equal(L.protasiOnomatos({ katheti: null, orizontia: false, ypsos: null }, null), 'Όψη');
});

test('ΤΟΜ-01 οριζόντια: ύψος από τη στάθμη του ορόφου ΚΑΙ απόλυτο· πεδίο = επίπεδο (1 mm)· εκτός ορίων δεν κουνιέται', () => {
  const { ctx, t } = neoCtx();
  ctx.orofos = '2'; ctx.tomes.efarmogi();
  let k = t.katastasi();
  assert.deepEqual([k.ypsos.sxetiko, k.ypsos.stathmi, k.ypsos.min, k.ypsos.max].map(v => +v.toFixed(6)), [1, 3.1, 0, 3.1]);
  assert.ok(Math.abs(k.ypsos.apolyto - 4.1) < 1e-9);
  assert.ok(Math.abs(epipedo(ctx).simeio.y - 4.1) < MM);
  assert.deepEqual(epipedo(ctx).menei, [0, -1, 0], 'μένει ό,τι είναι κάτω από το επίπεδο');

  assert.deepEqual(t.ypsos(1.2), { ok: true });
  k = t.katastasi();
  assert.ok(Math.abs(epipedo(ctx).simeio.y - (3.1 + L.diavaseMetra(L.morfiStathmis(k.ypsos.sxetiko)))) < MM, 'ό,τι γράφει το πεδίο «από τη στάθμη» είναι το επίπεδο');
  assert.ok(Math.abs(epipedo(ctx).simeio.y - L.diavaseMetra(L.morfiStathmis(k.ypsos.apolyto))) < MM, 'και το «απόλυτο»');
  assert.equal(L.morfiStathmis(k.ypsos.apolyto), '+4,30');

  assert.deepEqual(t.ypsos(5.5, true), { ok: true }, 'πληκτρολόγηση απόλυτου');
  assert.ok(Math.abs(t.katastasi().ypsos.sxetiko - 2.4) < 1e-9);
  assert.ok(Math.abs(epipedo(ctx).simeio.y - 5.5) < MM);

  const prin = epipedo(ctx).simeio.y;
  for (const [v, ap] of [[3.5, false], [-0.2, false], [2.9, true], [6.5, true], [null, false]]) {
    const r = ap ? t.ypsos(v, true) : t.ypsos(v);
    assert.equal(r.ok, false, `${v}`);
    assert.ok(r.minima.length > 10);
    assert.equal(epipedo(ctx).simeio.y, prin, 'η τομή δεν κουνήθηκε');
  }
  assert.match(t.ypsos(6.5, true).minima, /από \+3,10 έως \+6,20/, 'τα όρια του απόλυτου στο μήνυμα');

  // ο όροφος αλλάζει: το ύψος από τη στάθμη μένει, το απόλυτο ακολουθεί τη στάθμη του νέου ορόφου
  ctx.orofos = '1'; ctx.tomes.efarmogi();
  assert.ok(Math.abs(epipedo(ctx).simeio.y - 2.4) < MM);
});

test("3D-ΚΑΤ-03 tomiArxiki 'oratoi': ένας όροφος με τα δικά του όρια, πολλοί μαζί με όλα και αρχή στη μέση· το ύψος δεν περνά από το ένα στο άλλο", () => {
  const { ctx, t } = neoCtx({ tomiArxiki: 'oratoi' }), y = () => { const { stathmi, min, max, apolyto } = t.katastasi().ypsos; return [stathmi + min, stathmi + max, apolyto].map(v => +v.toFixed(6)); };
  ctx.leitourgia = 'one'; ctx.oratoiOrofoi = () => ctx.oratoi(); ctx.tomes.efarmogi();
  assert.deepEqual(y(), [0, 3.1, 1]);
  t.ypsos(0.4);
  ctx.leitourgia = 'all'; ctx.tomes.efarmogi();
  assert.deepEqual(y(), [0, 6.2, 3.1]);
  assert.ok(Math.abs(epipedo(ctx).simeio.y - 3.1) < MM);
  assert.deepEqual(t.ypsos(5.8), { ok: true });
  ctx.leitourgia = 'one'; ctx.orofos = '2'; ctx.tomes.efarmogi();
  assert.deepEqual(y(), [3.1, 6.2, 4.1]);
});

test('ΤΟΜ-01 κατακόρυφη: θέση στο σύστημα του έργου· πληκτρολόγηση = σύρσιμο (1 mm)· το slider κουμπώνει στο εκατοστό', () => {
  const { ctx, t } = neoCtx({ tomiArxiki: 'orofos' });   // ΤΟΜ-ΜΑΧ-01: ρητά η τομή του ορόφου (+1,00)
  t.katheti('x');
  let k = t.katastasi();
  assert.deepEqual([k.metra.min, k.metra.max], [-5.137, 5.004]);
  assert.equal(k.metra.timi, -0.07, 'ξεκινά στη μέση, στο εκατοστό');
  assert.ok(Math.abs(epipedo(ctx, 1).simeio.x - L.diavaseMetra(L.morfiMetron(k.metra.timi))) < MM, 'πεδίο = επίπεδο');

  // σύρσιμο: για κάθε θέση του slider το πεδίο (δύο δεκαδικά) είναι το επίπεδο
  for (let i = 0; i <= 1000; i += 7) {
    t.syre(i / 1000); k = t.katastasi();
    assert.ok(Math.abs(epipedo(ctx, 1).simeio.x - L.diavaseMetra(L.morfiMetron(k.metra.timi))) < MM, `slider ${i}`);
    assert.ok(k.metra.timi >= k.metra.min && k.metra.timi <= k.metra.max, `slider ${i} μέσα στα όρια`);
    assert.ok(Math.abs(k.thesi - i / 1000) < 0.001, `το slider μένει εκεί που το άφησε το χέρι (${i})`);
  }
  // πληκτρολόγηση της τιμής που έδειξε το σύρσιμο → ίδιο επίπεδο
  t.syre(0.731); const syrmeno = epipedo(ctx, 1).simeio.x, grammeno = L.morfiMetron(t.katastasi().metra.timi);
  t.syre(0.2);
  assert.deepEqual(t.metra(L.diavaseMetra(grammeno)), { ok: true });
  assert.ok(Math.abs(epipedo(ctx, 1).simeio.x - syrmeno) < MM);

  // άξονας y: θετικό y της κάτοψης = αρνητικό z του 3D
  t.katheti('y'); k = t.katastasi();
  assert.deepEqual([k.metra.min, k.metra.max], [0, 10.25]);
  assert.equal(k.metra.timi, L.stoEkatosto(5.125, 0, 10.25), 'άλλος άξονας: ξεκινά από τη μέση του, όχι από τη θέση του προηγούμενου');
  assert.deepEqual(t.metra(3.25), { ok: true });
  assert.ok(Math.abs(epipedo(ctx, 1).simeio.z - -3.25) < MM);
  assert.equal(t.katastasi().metra.timi, 3.25);
  const prin = epipedo(ctx, 1).simeio.z;
  const r = t.metra(10.3);
  assert.equal(r.ok, false);
  assert.match(r.minima, /Εκτός ορίων: 10,30 μ\..*από 0,00 έως 10,25 μ\./);
  assert.equal(epipedo(ctx, 1).simeio.z, prin);
  assert.equal(t.metra(-0.01).ok, false);
  t.katheti(null);
  assert.equal(t.metra(1).ok, false, 'χωρίς κατακόρυφη τομή');
  assert.equal(t.katastasi().metra, null);
});

test('ΤΟΜ-01 αναστροφή: αλλάζει η πλευρά που μένει, όχι η θέση· κατακόρυφη και οριζόντια χωριστά', () => {
  const { ctx, t } = neoCtx({ tomiArxiki: 'orofos' });   // ΤΟΜ-ΜΑΧ-01: ρητά η τομή του ορόφου (+1,00)
  t.katheti('x'); t.metra(1.2);
  assert.deepEqual(epipedo(ctx, 1).menei, [1, 0, 0]);
  t.anapodi();
  assert.deepEqual(epipedo(ctx, 1).menei, [-1, 0, 0], 'χωρίς όρισμα: η κατακόρυφη');
  assert.ok(Math.abs(epipedo(ctx, 1).simeio.x - 1.2) < MM);
  assert.deepEqual(epipedo(ctx, 0).menei, [0, -1, 0], 'η οριζόντια δεν άλλαξε');
  assert.equal(t.katastasi().anapodi, true);
  t.anapodi('orizontia');
  assert.deepEqual(epipedo(ctx, 0).menei, [0, 1, 0]);
  assert.ok(Math.abs(epipedo(ctx, 0).simeio.y - 1) < MM);
  assert.equal(t.katastasi().anapodiOrizontias, true);
  t.katheti(null); t.anapodi();
  assert.deepEqual(epipedo(ctx, 0).menei, [0, -1, 0], 'χωρίς κατακόρυφη, το πλήκτρο γυρίζει την οριζόντια');
});

test('ΤΟΜ-01 ετικέτες: ίδια τιμή με το πεδίο· το ύψος σε ένδειξη στη γωνία (ΚΑΤ-ΕΡΓ-01), η κατακόρυφη πάνω στο επίπεδο, και ακολουθούν', () => {
  const { ctx, t } = neoCtx({ tomiArxiki: 'orofos' });   // ΤΟΜ-ΜΑΧ-01: ρητά η τομή του ορόφου (+1,00)
  t.katheti('x'); t.metra(1.2);
  let e = t.katastasi().etiketes;
  assert.deepEqual(e.map(x => x.keimeno), ['+1,00 μ. (απόλυτο +1,00)', 'x = 1,20 μ.']);
  assert.deepEqual([e[0].thesi, e[0].gonia], [null, 'kato-aristera'], 'ΚΑΤ-ΕΡΓ-01: το ύψος δεν ζωγραφίζεται πια μέσα στο μοντέλο');
  assert.ok(Math.abs(e[1].thesi[0] - 1.2) < MM, 'η κατακόρυφη ετικέτα πάνω στο επίπεδο');
  t.metra(-2.5); t.ypsos(2);
  e = t.katastasi().etiketes;
  assert.deepEqual(e.map(x => x.keimeno), ['+2,00 μ. (απόλυτο +2,00)', 'x = −2,50 μ.']);
  assert.ok(Math.abs(e[1].thesi[0] - -2.5) < MM);
  ctx.orofos = '2'; ctx.tomes.efarmogi();
  assert.equal(t.katastasi().etiketes[0].keimeno, '+2,00 μ. (απόλυτο +5,10)');
  t.orizontia(false); t.katheti(null);
  assert.deepEqual(t.katastasi().etiketes, []);
  // η ετικέτα ζει στην επικάλυψη: σχεδιάζεται ΜΕΤΑ το μοντέλο, χωρίς επίπεδα τομής και χωρίς βάθος
  t.katheti('y');
  const klhseis = [], rr = { clippingPlanes: ['x'], autoClear: true, render: sk => { klhseis.push({ plana: rr.clippingPlanes.length, sk }); }, clearDepth() {} };
  for (const f of ctx.metaSxediasi) f(rr);
  assert.equal(klhseis.length, 1);
  assert.equal(klhseis[0].plana, 0, 'η ετικέτα δεν κόβεται από την τομή');
  assert.deepEqual(rr.clippingPlanes, ['x'], 'και τα επίπεδα επιστρέφουν');
  const sprites = []; klhseis[0].sk.traverse(o => { if (o.isSprite && o.visible) sprites.push(o); });
  assert.equal(sprites.length, 1);
  assert.equal(sprites[0].material.depthTest, false);
  assert.ok(sprites[0].scale.y > 0 && sprites[0].scale.x >= sprites[0].scale.y, 'μέγεθος σταθερό στην οθόνη, από την κάμερα');
});

test('ΚΑΤ-ΕΡΓ-01 ύψος τομής: μικρή ένδειξη κάτω αριστερά στον καμβά, με την ΚΟΙΝΗ υπόδειξη (ένας κανόνας CSS), κρυφή χωρίς τομή', () => {
  const stoixeio = () => ({ style: {}, hidden: false, textContent: '', className: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, remove() { this.vgike = true; } });
  const styles = [], paidia = [];
  const head = { querySelector: () => styles[0] || null, append: x => styles.push(x) };
  const { ctx } = neoCtx({ tomiArxiki: 'orofos' });   // ΤΟΜ-ΜΑΧ-01: ρητά η τομή του ορόφου (+1,00)
  const canvas = new Canvas();
  const doc = canvas.ownerDocument; const ftiaxe = doc.createElement;
  canvas.ownerDocument = { head, createElement: t => (t === 'canvas' ? ftiaxe() : stoixeio()) };
  canvas.parentElement = { append: x => paidia.push(x) };
  const t = tomes({ ...ctx, canvas });
  assert.equal(paidia.length, 1);
  const el = paidia[0];
  assert.equal(el.className, 'v3-ypodeixi v3-tomi-ypsos');
  assert.equal(el.attrs.role, 'status');
  assert.equal(styles.length, 1, 'ο κοινός κανόνας της υπόδειξης, μία φορά');
  assert.deepEqual([el.style.position, el.style.left, el.style.bottom], ['absolute', '100px', '8px']);
  t.efarmogi();
  assert.deepEqual([el.hidden, el.textContent], [false, '+1,00 μ. (απόλυτο +1,00)']);
  t.api.ypsos(2);
  assert.equal(el.textContent, '+2,00 μ. (απόλυτο +2,00)');
  t.api.orizontia(false);
  assert.equal(el.hidden, true, 'χωρίς οριζόντια τομή: κρυφή');
  // κανένα sprite για το ύψος: με μόνο την οριζόντια τομή η επικάλυψη δεν σχεδιάζει τίποτα
  t.api.orizontia(true);
  const kl = []; ctx.metaSxediasi.at(-1)({ clippingPlanes: [], autoClear: true, render: () => kl.push(1) });
  assert.equal(kl.length, 0);
  t.katastrofi();
  assert.equal(el.vgike, true);
});

test('ΤΟΜ-01 γραμμή τομής για την κάτοψη: από την ΙΔΙΑ κατάσταση, στη σωστή θέση, βέλη προς ό,τι μένει', () => {
  const { ctx, t } = neoCtx({ tomiArxiki: 'orofos' });   // ΤΟΜ-ΜΑΧ-01: ρητά η τομή του ορόφου (+1,00)
  t.katheti('x'); t.metra(1.2);
  let g = t.katastasi().grammi;
  assert.deepEqual(g, { a: [1.2, -0.6], b: [1.2, 10.85], thea: [1, 0] });
  assert.ok(g.thea[0] * epipedo(ctx, 1).menei[0] > 0, 'το βέλος δείχνει προς την πλευρά που μένει (x του 3D = x της κάτοψης)');
  t.anapodi();
  assert.deepEqual(t.katastasi().grammi.thea, [-1, 0]);
  t.anapodi(); t.katheti('y'); t.metra(3.25);
  g = t.katastasi().grammi;
  assert.deepEqual([g.a[1], g.b[1], g.thea], [3.25, 3.25, [0, -1]]);
  assert.ok(Math.abs(g.a[0] - -5.737) < 1e-9 && Math.abs(g.b[0] - 5.604) < 1e-9, 'από άκρη σε άκρη, με περιθώριο 0,60');
  assert.ok(-g.thea[1] * epipedo(ctx, 1).menei[2] > 0, 'y της κάτοψης = −z του 3D');
  t.anapodi();
  assert.deepEqual(t.katastasi().grammi.thea, [0, 1]);
  t.metra(7); assert.equal(t.katastasi().grammi.a[1], 7, 'μετακινείται μαζί με την τομή');
  t.katheti(null);
  assert.equal(t.katastasi().grammi, null);
});

test('ΤΟΜ-01 επίπεδα σε BCF (άξονες IFC, Z πάνω): σημείο πάνω στο επίπεδο, κατεύθυνση προς ό,τι ΔΕΝ φαίνεται', () => {
  assert.deepEqual(L.seIfc([1, 2, 3]), { x: 1, y: -3, z: 2 });
  assert.deepEqual(L.apoIfc(L.seIfc([1, 2, 3])), [1, 2, 3]);
  const { t } = neoCtx();
  t.katheti('y'); t.metra(3.25); t.ypsos(1.2);
  const [h, v] = t.katastasi().bcf.clipping_planes;
  assert.ok(Math.abs(h.location.z - 1.2) < MM);
  assert.deepEqual(h.direction, { x: 0, y: 0, z: 1 }, 'οριζόντια: κρύβει ό,τι είναι πάνω');
  assert.ok(Math.abs(v.location.y - 3.25) < MM, 'y του IFC = y της κάτοψης');
  assert.deepEqual(v.direction, { x: 0, y: 1, z: 0 }, 'κρύβει y > 3,25');
});

/** Πλήρες ctx για τις όψεις: τομές + ορατότητα + κάμερα (ψεύτικη πλοήγηση που κρατά ό,τι της δίνουν). */
function ctxOpseon() {
  const { ctx, t, gegonota } = neoCtx();
  const feats = id => [{ gid: `G${id}a`, ly: 'A' }, { gid: `G${id}b`, ly: 'B' }, { gid: `G${id}c`, ly: 'B' }, { ly: 'B' }];
  for (const id of ['1', '2']) ctx.FL.set(id, { id, meshes: [], feats: feats(id), kat: new KatastasiStoixeion(4), group: new THREE.Group() });
  ctx.oratotita = oratotita(ctx);
  ctx.ploigisi = {
    orismoi: [],
    katastasi: () => ({ thesi: ctx.camera.position.toArray(), stoxos: [0, 0, 0], bcf: kameraBcf(ctx.camera) }),
    orise(k, omala) { this.orismoi.push({ ...k, omala }); ctx.camera.position.set(...k.thesi); ctx.camera.lookAt(...k.stoxos); ctx.camera.updateMatrixWorld(); },
  };
  ctx.valeOrofo = async (id, leit) => { ctx.orofos = String(id); ctx.leitourgia = leit; ctx.tomes.efarmogi(); };
  ctx.opseis = opseis(ctx);
  return { ctx, t, gegonota, o: ctx.opseis.api };
}
const kryfa = ctx => [...ctx.FL.values()].flatMap(r => r.feats.map((s, i) => (r.kat.get(i, KANALI.kryfo) ? `${r.id}:${i}` : null)).filter(Boolean));

test('ΤΟΜ-01 όψη: δεύτερο κλικ όσο φορτώνει η πρώτη → μένει η τελευταία, όποια κι αν φορτώσει πρώτη· ίδιο και με άλλαγμα ορόφου', async () => {
  const { ctx, t, o } = ctxOpseon();
  ctx.orofos = '1'; ctx.leitourgia = 'one'; ctx.tomes.efarmogi();
  t.katheti('x'); t.metra(1.5); const proti = o.pare('Πρώτη', 'Α');
  ctx.orofos = '2'; ctx.tomes.efarmogi();
  t.katheti('y'); t.metra(3.25); const deyteri = o.pare('Δεύτερη', 'Β');
  const fortoseis = [];
  ctx.valeOrofo = (id, leit) => { ctx.orofos = String(id); ctx.leitourgia = leit; return new Promise(ok => fortoseis.push(ok)); };
  const a = o.anoixe(proti), b = o.anoixe(deyteri);
  fortoseis[1](); assert.deepEqual(await b, { ok: true });
  fortoseis[0](); assert.deepEqual(await a, { ok: true, akyri: true });
  assert.deepEqual([ctx.orofos, t.katastasi().katheti, t.katastasi().metra.timi], ['2', 'y', 3.25]);
  // ίδιος όροφος στις δύο όψεις: το κρίνει η σειρά των κλικ, όχι ο όροφος
  const c = o.anoixe({ ...proti, orofos: '2' }), d = o.anoixe(deyteri);
  fortoseis[3](); await d; fortoseis[2](); assert.equal((await c).akyri, true);
  assert.equal(t.katastasi().katheti, 'y');
  // ο χρήστης άλλαξε όροφο στο μεταξύ
  const e = o.anoixe(proti); ctx.orofos = '2'; fortoseis[4]();
  assert.equal((await e).akyri, true); assert.equal(t.katastasi().katheti, 'y');
});

test('ΤΟΜ-01 όψη: αποθήκευση → άνοιγμα = ίδια τομή, ίδια κάμερα, ίδια ορατότητα, ίδιος όροφος (και μέσα από σύνδεσμο)', async () => {
  const { ctx, t, o } = ctxOpseon();
  ctx.orofos = '2'; ctx.leitourgia = 'upto'; ctx.tomes.efarmogi();
  t.katheti('y'); t.metra(3.25); t.anapodi(); t.ypsos(1.2); t.anapodi('orizontia');
  ctx.oratotita.vale({ orofos: '2', id: 1 }, false); ctx.oratotita.vale({ orofos: '1', id: 0 }, false);
  ctx.camera.position.set(12, 7, -9); ctx.camera.lookAt(0, 0, 0); ctx.camera.updateMatrixWorld();
  const prinEpipeda = JSON.stringify(t.katastasi().epipeda), prinKryfa = kryfa(ctx), prinKamera = JSON.stringify(kameraBcf(ctx.camera));

  const opsi = o.pare('Τομή Α-Α @ y 3,25', 'Α');
  assert.ok(opsi, 'έγκυρη όψη');
  // μεταφέρσιμη μορφή για το ΤΟΜ-02: επίπεδο, όρια, όνομα, όροφος
  assert.deepEqual([opsi.v, opsi.onoma, opsi.gramma, opsi.orofos, opsi.leitourgia], [1, 'Τομή Α-Α @ y 3,25', 'Α', '2', 'upto']);
  assert.deepEqual(opsi.tomi, { orizontia: true, ypsos: 1.2, anapodiOrizontias: true, katheti: 'y', metra: 3.25, anapodi: true, kouti: null });
  assert.deepEqual(opsi.oria, { min: [-5.137, 0, -10.25], max: [5.004, 6.2, 0] });
  assert.equal(opsi.bcf.clipping_planes.length, 2);
  assert.ok(opsi.bcf.orthogonal_camera.view_to_world_scale > 0);
  assert.deepEqual(opsi.bcf.components.visibility, { default_visibility: true, exceptions: [{ ifc_guid: 'G1a' }, { ifc_guid: 'G2b' }] });
  assert.deepEqual(JSON.parse(JSON.stringify(opsi)), opsi, 'σκέτο JSON');

  // όλα αλλάζουν, και η όψη ανοίγει από το κείμενο του συνδέσμου
  t.katheti('x'); t.orizontia(false); ctx.oratotita.vale({}, true); ctx.oratotita.vale({ ly: 'B' }, false);
  ctx.camera.position.set(-3, 30, 2); ctx.camera.lookAt(0, 0, 0); ctx.orofos = '1'; ctx.leitourgia = 'one';
  const keimeno = L.opsiSeKeimeno(opsi);
  assert.match(keimeno, /^[A-Za-z0-9_-]+$/, 'ασφαλές για URL');
  const r = await o.anoixe(L.opsiApoKeimeno(keimeno), false);
  assert.deepEqual(r, { ok: true });
  assert.deepEqual([ctx.orofos, ctx.leitourgia], ['2', 'upto']);
  assert.equal(JSON.stringify(t.katastasi().epipeda), prinEpipeda, 'ίδια τομή');
  assert.deepEqual(kryfa(ctx), prinKryfa, 'ίδια ορατότητα');
  const k = ctx.ploigisi.orismoi.at(-1);
  assert.equal(k.provoli, 'orthografiki');
  assert.equal(k.omala, false);
  for (const [a, b] of [[k.thesi, [12, 7, -9]], [k.stoxos, [0, 0, 0]]]) a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `κάμερα ${a} ≠ ${b}`));
  const meta = JSON.parse(JSON.stringify(kameraBcf(ctx.camera))), prin = JSON.parse(prinKamera);
  for (const p of ['camera_view_point', 'camera_direction']) for (const a of 'xyz') assert.ok(Math.abs(meta.orthogonal_camera[p][a] - prin.orthogonal_camera[p][a]) < 1e-6, `${p}.${a}`);
  assert.equal(k.ypsos, opsi.bcf.orthogonal_camera.view_to_world_scale, 'ίδια κλίμακα');
});

test('ΤΟΜ-01 όψη: ό,τι δεν είναι έγκυρο δεν αλλάζει τίποτα (κομμένος σύνδεσμος, άλλη έκδοση, άγνωστος όροφος, κακό όνομα)', async () => {
  const { ctx, t, o } = ctxOpseon();
  t.katheti('x'); t.metra(1.2);
  const opsi = o.pare('Όψη 1'), prin = JSON.stringify(t.katastasi().epipeda);
  assert.equal(o.pare(''), null);
  assert.equal(o.pare('   '), null);
  assert.equal(o.pare('α'.repeat(81)), null);
  assert.equal(L.opsiApoKeimeno('!!!'), null);
  assert.equal(L.opsiApoKeimeno(L.opsiSeKeimeno(opsi).slice(0, 40)), null);
  assert.equal(L.opsiApoKeimeno(L.opsiSeKeimeno({ ...opsi, v: 2 })), null);
  for (const kako of [null, {}, { ...opsi, v: 2 }, { ...opsi, tomi: { ...opsi.tomi, katheti: 'z' } }, { ...opsi, tomi: { ...opsi.tomi, metra: 'x' } },
    { ...opsi, leitourgia: 'ola' }, { ...opsi, bcf: { ...opsi.bcf, clipping_planes: [{ location: {}, direction: {} }] } }, { ...opsi, orofos: '9' }]) {
    const r = await o.anoixe(kako);
    assert.equal(r.ok, false);
    assert.ok(r.minima);
    assert.equal(JSON.stringify(t.katastasi().epipeda), prin);
  }
  assert.equal(ctx.ploigisi.orismoi.length, 0);
  assert.deepEqual(L.egkyriOpsi(opsi), opsi, 'η έγκυρη περνά αυτούσια');
  assert.notEqual(L.egkyriOpsi(opsi), opsi, 'ως αντίγραφο');
});

test('ΤΟΜ-01 ορατότητα από όψη: προεπιλογή «κρυφό» + εξαιρέσεις, μόνο στους ορόφους που φαίνονται', () => {
  const { ctx } = ctxOpseon();
  ctx.orofos = '1'; ctx.leitourgia = 'one';
  ctx.oratotita.api.orise({ default_visibility: false, exceptions: [{ ifc_guid: 'G1b' }, { ifc_guid: 'G2a' }] });
  assert.deepEqual(kryfa(ctx), ['1:0', '1:2', '1:3'], 'όροφος 1: μόνο το G1b· ο 2 δεν φαίνεται, άρα δεν αγγίζεται');
  ctx.oratotita.api.orise({ default_visibility: true, exceptions: [] });
  assert.deepEqual(kryfa(ctx), []);
});

test('ΤΟΜ-01-Δ1: στοιχεία με gid = λίστα GlobalId → αποθήκευση → άνοιγμα = ίδια ορατότητα, ένα ifc_guid ανά GUID', async () => {
  const { ctx, o } = ctxOpseon();
  const r1 = ctx.FL.get('1');
  r1.feats = [{ gid: ['L1', 'L2', 'L3'], ly: 'A' }, { gid: 'G1b', ly: 'B' }, { gid: ['L4', 'L5'], ly: 'B' }, { ly: 'B' }];
  ctx.orofos = '1'; ctx.leitourgia = 'one'; ctx.tomes.efarmogi();
  r1.kat.set(0, KANALI.kryfo, true); r1.kat.set(3, KANALI.kryfo, true);
  const opsi = o.pare('TEST');
  assert.ok(opsi, 'η όψη αποθηκεύεται');
  const ex = opsi.bcf.components.visibility.exceptions.map(e => e.ifc_guid).sort();
  assert.ok(ex.every(g => typeof g === 'string'), 'ένα GUID ανά component (BCF 3.0)');
  assert.deepEqual(ex, opsi.bcf.components.visibility.default_visibility ? ['L1', 'L2', 'L3'] : ['G1b', 'L4', 'L5']);
  const prin = kryfa(ctx);
  ctx.oratotita.api.orise({ default_visibility: true, exceptions: [] });
  assert.deepEqual(kryfa(ctx), []);
  assert.deepEqual(await o.anoixe(L.opsiApoKeimeno(L.opsiSeKeimeno(opsi))), { ok: true });
  assert.deepEqual(kryfa(ctx).filter(k => k !== '1:3'), prin.filter(k => k !== '1:3'), 'ίδια ορατότητα (το 1:3 χωρίς GlobalId παίρνει την προεπιλογή)');
  // στοιχείο που ένα μόνο από τα GUID του είναι στις εξαιρέσεις: φαίνεται / κρύβεται όλο
  ctx.oratotita.api.orise({ default_visibility: false, exceptions: [{ ifc_guid: 'L5' }] });
  assert.deepEqual(kryfa(ctx), ['1:0', '1:1', '1:3']);
});

test('ΤΟΜ-01-Δ1: η όψη που απορρίπτεται λέει τον πραγματικό λόγο, όχι πάντα «όνομα»', () => {
  const { ctx, o } = ctxOpseon();
  ctx.orofos = '1'; ctx.leitourgia = 'one'; ctx.tomes.efarmogi();
  assert.deepEqual(o.pareMeLogo('   '), { opsi: null, logos: 'το όνομα θέλει 1 έως 80 χαρακτήρες' });
  const kali = o.pareMeLogo('TEST');
  assert.equal(kali.logos, null); assert.ok(kali.opsi);
  const vis = kali.opsi.bcf.components.visibility;
  const kako = { ...kali.opsi, bcf: { ...kali.opsi.bcf, components: { visibility: { ...vis, exceptions: [{ ifc_guid: ['a', 'b'] }] } } } };
  assert.equal(L.egkyriOpsi(kako), null);
  assert.match(L.logosAkyrisOpsis(kako), /GlobalId/);
  assert.doesNotMatch(L.logosAkyrisOpsis(kako), /όνομα/);
  assert.equal(L.logosAkyrisOpsis(kali.opsi), null);
});

test('ΤΟΜ-01-Δ1: gidLista και oratotitaBcf με λίστες', () => {
  assert.deepEqual(L.gidLista('a'), ['a']);
  assert.deepEqual(L.gidLista(['a', '', 3, 'b']), ['a', 'b']);
  assert.deepEqual([L.gidLista(''), L.gidLista(null), L.gidLista(undefined), L.gidLista({})], [[], [], [], []]);
  const r = L.oratotitaBcf([{ gid: ['a', 'b'], orato: false }, { gid: 'c', orato: true }, { gid: ['c', 'd'], orato: true }, { gid: [], orato: false }]);
  assert.deepEqual(r.visibility.exceptions, [{ ifc_guid: 'a' }, { ifc_guid: 'b' }]);
  assert.equal(r.xoris_gid, 1, 'λίστα χωρίς GUID = χωρίς GlobalId');
});

test('ΤΟΜΗ-DEB-01: debounce leading + trailing, flush, cancel (ψεύτικο ρολόι)', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const kl = [], d = L.debounce(x => kl.push(x), 100);
  d(1); assert.deepEqual(kl, [1], 'leading: η πρώτη κλήση αμέσως');
  d(2); d(3); t.mock.timers.tick(99); d(4);   // το παράθυρο μετρά από την τελευταία κλήση
  t.mock.timers.tick(99); assert.deepEqual(kl, [1]);
  t.mock.timers.tick(1); assert.deepEqual(kl, [1, 4], 'trailing: μία κλήση, με τα τελευταία ορίσματα');
  t.mock.timers.tick(500); d(5); assert.deepEqual(kl, [1, 4, 5], 'νέα ριπή: πάλι αμέσως');
  t.mock.timers.tick(100); assert.deepEqual(kl, [1, 4, 5], 'ριπή μίας κλήσης: χωρίς trailing');
  d(6); d(7); assert.equal(d.ekkremei(), true); d.flush(); assert.deepEqual(kl, [1, 4, 5, 6, 7], 'flush: η εκκρεμής τώρα');
  t.mock.timers.tick(100); assert.deepEqual(kl, [1, 4, 5, 6, 7], 'μετά το flush τίποτα διπλό');
  d(8); d(9); d.cancel(); t.mock.timers.tick(100); assert.deepEqual(kl, [1, 4, 5, 6, 7, 8], 'cancel: η εκκρεμής πετιέται');
});

test('ΤΟΜΗ-DEB-01: ριπή σύρσιμου → η πρώτη αλλαγή γεμίζει αμέσως, οι υπόλοιπες σε ΜΙΑ ενημέρωση στο τέλος· οι εντολές αμέσως', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { ctx, t: api } = neoCtx();
  ctx.FL.set('1', {}); ctx.FL.set('2', {});
  const kl = [];
  ctx.gemisma.kommena = (rec, energa) => kl.push(energa);
  api.katheti('x');
  assert.equal(kl.length, 2, 'μεμονωμένη εντολή: σύγχρονα, για τους 2 ορόφους');
  for (let i = 0; i <= 10; i++) api.syre(i / 10);   // ριπή: 11 γεγονότα σύρσιμου
  assert.equal(kl.length, 4, 'leading: το πρώτο γεγονός της ριπής γεμίζει αμέσως');
  t.mock.timers.tick(99);
  assert.equal(kl.length, 4, 'όσο τρέχει η ριπή, καμία άλλη ενημέρωση');
  t.mock.timers.tick(1);
  assert.equal(kl.length, 6, 'trailing: ΜΙΑ ενημέρωση στο τέλος της ριπής (2 όροφοι)');
  assert.equal(kl[5], ctx.renderer.clippingPlanes, 'με τα επίπεδα του τελευταίου γεγονότος');
  t.mock.timers.tick(500); assert.equal(kl.length, 6, 'τίποτα διπλό');
  api.syre(0.5); api.syre(0.6);
  assert.equal(kl.length, 8, 'νέα ριπή: leading αμέσως, το 0.6 εκκρεμεί');
  api.gemismaTora();
  assert.equal(kl.length, 10, 'flush (gemismaTora): η εκκρεμής τώρα');
  t.mock.timers.tick(100); assert.equal(kl.length, 10, 'μετά το flush τίποτα διπλό');
  api.syre(0.7); api.syre(0.8);
  assert.equal(kl.length, 12);
  api.thesi(0.3);
  assert.equal(kl.length, 14, 'εντολή μέσα σε ριπή: σύγχρονα, με τη δική της κατάσταση· η εκκρεμής του 0.8 δεν τρέχει μετά');
  t.mock.timers.tick(100); assert.equal(kl.length, 14);
  api.syre(0.1); api.syre(0.2);
  assert.equal(kl.length, 16);
  ctx.tomes.katastrofi();   // cancel: ο χρονιστής καθαρίζεται
  t.mock.timers.tick(100); assert.equal(kl.length, 16, 'μετά την καταστροφή καμία εκκρεμής ενημέρωση');
});

test('ΤΟΜ-ΜΑΧ-01 (εισιτήριο 721): στο πρώτο άνοιγμα η οριζόντια ΔΕΝ κόβει και το slider στο ανώτατο του κτιρίου· η επιλογή του χρήστη, ο σύνδεσμος και άλλος όροφος την αλλάζουν', () => {
  let { ctx, t } = neoCtx();
  const ypsos = () => t.katastasi().ypsos;
  const poche = []; ctx.FL.set('1', {}); ctx.gemisma.kommena = (rec, energa) => poche.push(energa.length);
  // ανώτατο = το πάνω bbox του 2ου ορόφου (6,20), όχι το ύψος τομής του 1ου (+1,00)· slider τέρμα πάνω
  t.orizontia(true);
  assert.deepEqual([ypsos().sxetiko, ypsos().apolyto, ypsos().max, ypsos().klasma].map(v => +v.toFixed(6)), [6.2, 6.2, 6.2, 1]);
  // καμία κοπή στο πρώτο άνοιγμα: όχι επίπεδο πάνω στις άνω όψεις (μη ντετερμινιστικό), ούτε poche, ούτε ένδειξη, ούτε BCF
  assert.equal(ctx.renderer.clippingPlanes.length, 0, 'arxiki: κανένα ενεργό clipping plane');
  assert.deepEqual(poche, [0], 'arxiki: το poche χωρίς επίπεδο');
  assert.deepEqual([t.katastasi().epipeda, t.katastasi().bcf.clipping_planes, t.katastasi().etiketes], [[], [], []]);
  t.katheti('x');
  assert.equal(ctx.renderer.clippingPlanes.length, 1, 'arxiki + κατακόρυφη: μόνο η κατακόρυφη κόβει');
  t.katheti(null);
  // η πρώτη κίνηση του χρήστη (slider τέρμα πάνω, ίδια τιμή) ξεκινά την κοπή
  t.syreYpsos(1);
  assert.ok(Math.abs(epipedo(ctx).simeio.y - 6.2) < MM, 'μετά την πρώτη κίνηση: κόβει');
  ({ ctx, t } = neoCtx());
  ctx.leitourgia = 'one'; ctx.tomes.efarmogi();
  assert.ok(Math.abs(ypsos().apolyto - 6.2) < 1e-9, 'από το ευρετήριο όλου του κτιρίου, όχι μόνο όσων φαίνονται');
  // άλλος όροφος ⇒ η επιλογή του χρήστη: το ύψος τομής του ορόφου, και μένει έτσι και στην επιστροφή
  ctx.leitourgia = 'upto'; ctx.orofos = '2'; ctx.tomes.efarmogi();
  assert.deepEqual([ypsos().sxetiko, ypsos().apolyto].map(v => +v.toFixed(6)), [1, 4.1]);
  ctx.orofos = '1'; ctx.tomes.efarmogi();
  assert.ok(Math.abs(ypsos().apolyto - 1) < 1e-9);
  assert.ok(Math.abs(ypsos().max - 6.2) < 1e-9, 'το slider φτάνει ως το ανώτατο και στον 1ο');
  // πληκτρολόγηση / slider: ισχύει η τιμή του χρήστη
  ({ ctx, t } = neoCtx()); t.ypsos(2);
  assert.ok(Math.abs(ypsos().sxetiko - 2) < 1e-9);
  ({ ctx, t } = neoCtx()); t.syreYpsos(0.5);
  assert.ok(Math.abs(ypsos().sxetiko - 3.1) < 1e-9);
  // σύνδεσμος / BCF: μετρά η κατάσταση του συνδέσμου (ypsos null = το ύψος τομής του ορόφου, όπως πριν)
  ({ ctx, t } = neoCtx()); t.orise({ orizontia: true, ypsos: null });
  assert.ok(Math.abs(ypsos().sxetiko - 1) < 1e-9);
  ({ ctx, t } = neoCtx()); t.orise({ orizontia: true, ypsos: 0.5 });
  assert.ok(Math.abs(ypsos().sxetiko - 0.5) < 1e-9);
  // η μελέτη διαμερίσματος (tomiArxiki: 'orofos') μένει όπως ήταν
  ({ ctx, t } = neoCtx({ tomiArxiki: 'orofos' })); t.orizontia(true);
  assert.deepEqual([ypsos().sxetiko, ypsos().max].map(v => +v.toFixed(6)), [1, 3.1]);
  assert.ok(Math.abs(epipedo(ctx).simeio.y - 1) < MM, 'η μελέτη κόβει από την αρχή, στο ύψος τομής');
  // χωρίς bbox στο ευρετήριο: το ύψος τομής του ορόφου (καμία σταθερά)
  ({ ctx, t } = neoCtx()); ctx.oria = () => new THREE.Box3(); t.orizontia(true);
  assert.ok(Math.abs(ypsos().sxetiko - 1) < 1e-9);
  assert.ok(Math.abs(epipedo(ctx).simeio.y - 1) < MM, 'χωρίς ανώτατο: κόβει όπως πριν');
});

test('εισιτήριο 731: στο arxiki το κουμπί «Οριζόντια» (κλικ χωρίς όρισμα) κόβει με ΕΝΑ κλικ στο ύψος τομής του ορόφου· το επόμενο τη σβήνει', () => {
  const { ctx, t } = neoCtx();
  assert.equal(t.katastasi().ypsos.arxiki, true, 'πρώτο άνοιγμα');
  assert.equal(t.orizontia(), true, 'πρώτο κλικ: κόβει (πριν έσβηνε, και ήθελε δεύτερο κλικ)');
  const y = t.katastasi().ypsos;
  assert.deepEqual([y.arxiki, +y.sxetiko.toFixed(6)], [false, 1], 'όχι πια arxiki: το ύψος τομής του ορόφου (+1,00), όχι το ανώτατο');
  assert.equal(ctx.renderer.clippingPlanes.length, 1);
  assert.ok(Math.abs(epipedo(ctx).simeio.y - 1) < MM, 'κόβει στο +1,00');
  assert.equal(t.orizontia(), false, 'δεύτερο κλικ: σβήνει');
  assert.equal(ctx.renderer.clippingPlanes.length, 0);
  // ρητό orizontia(true) στο arxiki: ήδη αναμμένη, τίποτα δεν αλλάζει· σβηστή → αναμμένη κόβει (ΤΟΜ-ΜΑΧ-01)
  const b = neoCtx();
  assert.deepEqual([b.t.orizontia(true), b.t.katastasi().ypsos.arxiki, b.ctx.renderer.clippingPlanes.length], [true, true, 0]);
  b.t.orizontia(false); b.t.orizontia(true);
  assert.deepEqual([b.t.katastasi().ypsos.arxiki, b.ctx.renderer.clippingPlanes.length], [false, 1]);
  // η μελέτη (tomiArxiki 'orofos'): κανένα arxiki, το κουμπί εναλλάσσει όπως πάντα
  const m = neoCtx({ tomiArxiki: 'orofos' });
  assert.deepEqual([m.t.orizontia(), m.t.orizontia()], [false, true]);
});

test('εισιτήριο 731: στο arxiki η αναστροφή της οριζόντιας δεν κάνει τίποτα· μετά την πρώτη κοπή λειτουργεί', () => {
  const { ctx, t } = neoCtx();
  t.anapodi('orizontia');
  assert.deepEqual([t.katastasi().anapodiOrizontias, ctx.renderer.clippingPlanes.length], [false, 0], 'arxiki: καμία σιωπηλή αλλαγή (κουμπί)');
  t.anapodi();
  assert.equal(t.katastasi().anapodiOrizontias, false, 'arxiki: ούτε το πλήκτρο \\ (χωρίς όρισμα)');
  t.katheti('x'); t.anapodi();
  assert.deepEqual([t.katastasi().anapodi, t.katastasi().anapodiOrizontias], [true, false], 'η κατακόρυφη αναστρέφεται κανονικά');
  t.katheti(null); t.ypsos(1); t.anapodi('orizontia');
  assert.equal(t.katastasi().anapodiOrizontias, true, 'μετά την κοπή: αναστρέφεται');
});

test('εισιτήριο 731: η ανάγνωση της κατάστασης δεν σβήνει το arxiki· σβήνει η εφαρμογή σε άλλο όροφο', () => {
  const { ctx, t } = neoCtx();
  ctx.orofos = '2';
  assert.equal(t.katastasi().ypsos.arxiki, false, 'σε άλλο όροφο η ανάγνωση δεν δείχνει arxiki');
  ctx.orofos = '1';
  assert.equal(t.katastasi().ypsos.arxiki, true, 'η ανάγνωση δεν άλλαξε τίποτα');
  ctx.orofos = '2'; ctx.tomes.efarmogi(); ctx.orofos = '1'; ctx.tomes.efarmogi();
  assert.equal(t.katastasi().ypsos.arxiki, false, 'η εφαρμογή σε άλλο όροφο τελειώνει το arxiki, και στην επιστροφή');
});

test('ΤΟΜ-ΜΑΧ-01 (εισιτήριο 721): όψη αποθηκευμένη στο arxiki → ξανανοίγει χωρίς clipping plane (όχι επίπεδο στο ανώτατο)', async () => {
  const { ctx, t, o } = ctxOpseon();
  assert.equal(t.katastasi().ypsos.arxiki, true);
  const opsi = JSON.parse(JSON.stringify(o.pare('Αρχική')));   // όπως σύνδεσμος / αρχείο
  assert.deepEqual([opsi.tomi.orizontia, opsi.tomi.ypsos, opsi.bcf.clipping_planes], [false, null, []]);
  t.ypsos(2);
  assert.equal(ctx.renderer.clippingPlanes.length, 1, 'στο μεταξύ ο χρήστης έκοψε');
  assert.deepEqual(await o.anoixe(opsi, false), { ok: true });
  assert.deepEqual([ctx.renderer.clippingPlanes.length, t.katastasi().epipeda, t.katastasi().orizontia], [0, [], false]);
});
