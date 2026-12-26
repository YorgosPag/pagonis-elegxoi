// 3D-ΜΕΣΑ-01, φάση 1: «Μπες μέσα» σε χώρο — θέση ματιού, περπάτημα με όρια, ματιά, έξοδος, ανθρωπάκι.
import './v3_three.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const THREE = await import('three');
const {
  APO_TOIXO, ENDEIXI_SYRSIS, EXODOS_RODELAS, MEGISTI_KLISI, ORIO_KLIK_PX, dontiaRodelas, PERITHORIO, YPSOS_MATIOU, anthropaki, einaiXoros, empodiaApoFeats, epitrepetai, kinise, megistosXoros, stonToixo,
  mesaEnergo, mpesMesa, simeioMesa, xorosApoOthoni, xorosStinAktina, ORIA_MATIOU, kopseYpsos, ypsosApoUrl, urlMeYpsos, yMatiou,
} = await import('../../public/v3/mesa.js');
const index = await import('../../public/v3/index.js');
const { ypologismosNdc } = await import('../../public/v3/pyrinas.js');

// Όροφος στη στάθμη 6,00: σαλόνι 5×5, υπνοδωμάτιο 4×4 δίπλα (κοινός τοίχος στο x = 5), χώρος άλλου ορόφου, πλάκα.
const L = 6;
const feats = [
  { n: 'ΣΑΛΟΝΙ', ifc: 'IfcSpace', bb: [0, L, -8, 5, L + 2.9, -3] },
  { n: 'ΥΠΝΟΔΩΜΑΤΙΟ', ifc: ['IfcSpace'], bb: [5.2, L, -8, 9.2, L + 2.9, -4] },
  { n: 'ΑΠΟΘΗΚΗ ΥΠΟΓΕΙΟΥ', ifc: 'IfcSpace', bb: [0, L - 3.2, -8, 20, L - 0.3, 0] },
  { n: 'ΠΛΑΚΑ', ifc: 'IfcSlab', bb: [-1, L - 0.2, -9, 15, L, 0] },
  { n: 'ΧΩΡΙΣ bb', ifc: 'IfcSpace' },
];
const kontaPin = (a, b, e = 1e-9) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < e, `${a} ≠ ${b}`));

function psevtoV3() {
  const kliseis = [];
  let tora = { provoli: 'orthografiki', thesi: [20, 30, 20], stoxos: [4, 6, -5], ypsos: 25 };
  return {
    kliseis,
    kamera: {
      katastasi: () => structuredClone(tora),
      orise: (k, omala = true) => { kliseis.push({ ...structuredClone(k), omala }); tora = { ...tora, ...structuredClone(k) }; },
    },
  };
}
const teleytaia = v3 => v3.kliseis.at(-1);

test('χώρος: μόνο IfcSpace με κουτί· ο μεγαλύτερος σε κάτοψη', () => {
  assert.deepEqual(feats.map(einaiXoros), [true, true, true, false, false]);
  assert.equal(megistosXoros(feats, [0, 1]), 0);
  assert.equal(megistosXoros(feats), 2, 'χωρίς λίστα: όλοι οι χώροι');
  assert.equal(megistosXoros(feats, [3, 4]), null);
  assert.equal(megistosXoros(null), null);
});

test('θέση ματιού: 1,70 πάνω από το δάπεδο, μέσα στον χώρο, ματιά προς το κέντρο κατά τον μακρύ άξονα', () => {
  const { thesi, stoxos } = simeioMesa({ bb: [0, L, -8, 6, L + 2.9, -4] });   // μακρύς άξονας Χ
  assert.equal(thesi[1], L + YPSOS_MATIOU);
  assert.equal(stoxos[1], thesi[1], 'οριζόντια ματιά');
  kontaPin(thesi, [APO_TOIXO, L + 1.7, -6]);
  kontaPin(stoxos, [3, L + 1.7, -6]);
  const z = simeioMesa({ bb: [0, 0, 0, 2, 3, 6] });                            // μακρύς άξονας Ζ
  kontaPin(z.thesi, [1, 1.7, 6 - APO_TOIXO]);
  kontaPin(z.stoxos, [1, 1.7, 3]);
});

test('θέση ματιού: στο σημείο του αφήματος, ποτέ πάνω στον τοίχο· χαμηλό ταβάνι', () => {
  const bb = [0, 0, 0, 4, 2.9, 4];
  kontaPin(simeioMesa({ bb, simeio: [1, 1] }).thesi, [1, 1.7, 1]);
  kontaPin(simeioMesa({ bb, simeio: [-3, 9] }).thesi, [APO_TOIXO, 1.7, 4 - APO_TOIXO]);
  const k = simeioMesa({ bb, simeio: [2, 2] });
  assert.ok(Math.hypot(k.stoxos[0] - 2, k.stoxos[2] - 2) >= 0.5, 'πάνω στο κέντρο: η ματιά έχει κατεύθυνση');
  assert.ok(Math.abs(simeioMesa({ bb: [0, 0, 0, 4, 1.2, 4] }).thesi[1] - 1.1) < 1e-9, 'κάτω από το ταβάνι');
  assert.equal(simeioMesa({ bb, ypsos: 1.2 }).thesi[1], 1.2);
  kontaPin(simeioMesa({ bb: [0, 0, 0, 0.4, 3, 4], simeio: [0, 2] }).thesi, [0.2, 1.7, 2]);   // στενός: στη μέση
});

test('ακτίνα: ο πλησιέστερος χώρος· έξω ή παράλληλα: τίποτα', () => {
  const pano = xorosStinAktina([2, 20, -5], [0, -1, 0], feats);
  assert.equal(pano.i, 0); assert.ok(Math.abs(pano.t - (20 - L - 2.9)) < 1e-9);
  assert.equal(xorosStinAktina([7, 20, -6], [0, -1, 0], feats).i, 1);
  assert.equal(xorosStinAktina([30, 20, -5], [0, -1, 0], feats), null);
  assert.equal(xorosStinAktina([2, 20, -5], [0, 1, 0], feats), null, 'πίσω από την αρχή');
  assert.equal(xorosStinAktina([2, L + 1, -5], [1, 0, 0], feats).t, 0, 'μέσα στον χώρο: t = 0');
});

test('όρια: μέσα στους χώρους ± περιθώριο, ολίσθηση κατά μήκος του τοίχου', () => {
  const bbs = [feats[0].bb, feats[1].bb];
  assert.ok(epitrepetai(5.1, -6, bbs), 'ο λεπτός τοίχος ανάμεσα σε γειτονικούς χώρους περνιέται');
  assert.ok(epitrepetai(-PERITHORIO, -5, bbs) && !epitrepetai(-PERITHORIO - 0.01, -5, bbs));
  assert.deepEqual(kinise(1, -5, -2, 0.5, bbs), [1, -4.5], 'πάνω στον τοίχο: μένει η κίνηση κατά μήκος του');
  assert.deepEqual(kinise(1, -3.1, 0, 1, bbs), [1, -3.1], 'κάθετα στον τοίχο: στάση');
  assert.deepEqual(kinise(1, -5, 1, 1, bbs), [2, -4]);
  assert.deepEqual(kinise(1, -5, 1, 5, bbs), [2, -5], 'λοξά στον τοίχο: μένει η κίνηση κατά Χ');
});

test('μπες μέσα / βήματα / ματιά / έξοδος (χωρίς canvas: μόνο το api)', () => {
  const v3 = psevtoV3();
  const prin = v3.kamera.katastasi();
  let vgike = null;
  const m = mpesMesa(v3, { feats, xoros: 0, otanVgei: p => { vgike = p; } });
  assert.ok(m.energo); assert.equal(mesaEnergo(v3), m);
  const k0 = teleytaia(v3);
  assert.equal(k0.provoli, 'prooptiki'); assert.equal(k0.omala, true, 'ομαλή είσοδος');
  kontaPin(k0.thesi, [APO_TOIXO, L + 1.7, -5.5]);
  assert.ok(k0.stoxos[0] > k0.thesi[0] && Math.abs(k0.stoxos[1] - k0.thesi[1]) < 1e-9, 'κοιτά προς το κέντρο (+Χ)');

  m.vima(1);
  const k1 = teleytaia(v3);
  assert.equal(k1.omala, false, 'κάθε βήμα άμεσο');
  kontaPin(k1.thesi, [APO_TOIXO + 1, L + 1.7, -5.5]);
  m.vima(0, 1);                                      // δεξιά όταν κοιτάς +Χ (Y πάνω) = +Ζ
  kontaPin(teleytaia(v3).thesi, [APO_TOIXO + 1, L + 1.7, -4.5]);
  m.vima(-50);                                       // πίσω, μέσα από τον τοίχο: σταματά στο όριο
  assert.ok(teleytaia(v3).thesi[0] >= -PERITHORIO);
  for (let i = 0; i < 100; i++) m.vima(0.5);         // μπροστά: περνά στο υπνοδωμάτιο, όχι στον χώρο του άλλου ορόφου
  assert.ok(teleytaia(v3).thesi[0] > 9 && teleytaia(v3).thesi[0] <= 9.2 + PERITHORIO);

  m.kita(0, 10);
  const k2 = teleytaia(v3), d = k2.stoxos.map((v, i) => v - k2.thesi[i]);
  assert.ok(Math.abs(Math.asin(d[1] / Math.hypot(...d)) - MEGISTI_KLISI) < 1e-9, 'ματιά πάνω έως 80°');
  assert.equal(m.katastasi().pitch, MEGISTI_KLISI);

  m.exodos();
  assert.ok(!m.energo); assert.equal(mesaEnergo(v3), null);
  const kt = teleytaia(v3);
  assert.deepEqual({ ...kt, omala: undefined }, { ...prin, omala: undefined }, 'πίσω στην προηγούμενη όψη');
  assert.equal(kt.omala, true);
  assert.deepEqual(vgike, prin);
  const n = v3.kliseis.length;
  m.vima(1); m.exodos();
  assert.equal(v3.kliseis.length, n, 'μετά την έξοδο: τίποτα');
});

test('δεύτερο «μπες μέσα»: κρατά την όψη πριν από το πρώτο· όχι χώρος ⇒ null', () => {
  const v3 = psevtoV3();
  const prin = v3.kamera.katastasi();
  let vgikan = 0;
  const a = mpesMesa(v3, { feats, xoros: 0, otanVgei: () => vgikan++ });
  const b = mpesMesa(v3, { feats, xoros: 1 });
  assert.ok(!a.energo && b.energo); assert.equal(vgikan, 0, 'η αλλαγή χώρου δεν είναι έξοδος');
  assert.deepEqual(b.prin, prin);
  assert.equal(mpesMesa(v3, { feats, xoros: 3 }), null);
  assert.equal(mpesMesa(v3, { feats, xoros: 4 }), null);
  assert.equal(mesaEnergo(v3), b);
});

// --- ψεύτικο DOM: EventTarget της node, target του γεγονότος = ο canvas
function psevtoDom() {
  const raf = [];
  const dv = Object.assign(new EventTarget(), {
    requestAnimationFrame: f => { raf.push(f); return raf.length; },
    cancelAnimationFrame: () => { raf.length = 0; },
  });
  const egg = { defaultView: dv, elementFromPoint: () => canvas };
  const goneas = new EventTarget();
  const canvas = Object.assign(new EventTarget(), {
    parentElement: goneas, ownerDocument: egg, setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 100 }),
  });
  const trexe = t => { const f = raf.splice(0); f.forEach(g => g(t)); };
  // καρέ ανά 50 ms από t0 έως t1 (το βήμα κόβεται στα 0,1 s ανά καρέ: κρυμμένη καρτέλα)
  const kare = (t0, t1) => { for (let t = t0; t <= t1; t += 50) trexe(t); };
  return { dv, egg, goneas, canvas, raf, trexe, kare };
}
function gegonos(typos, pedia, target) {
  const e = new Event(typos, { cancelable: true });
  Object.assign(e, pedia);
  if (target) Object.defineProperty(e, 'target', { value: target });
  return e;
}

// (η stopPropagation στο capture του γονέα δεν φαίνεται σε EventTarget χωρίς δέντρο· ελέγχεται αν κλήθηκε)
function stamatima(e) { const r = { e, nai: false }; e.stopPropagation = () => { r.nai = true; }; return r; }

test('canvas: σύρσιμο = ματιά (η κίνηση δεν φτάνει στην πλοήγηση), ροδέλα = βήμα, πλήκτρα = περπάτημα, Esc = έξοδος', () => {
  const v3 = psevtoV3(), { dv, goneas, canvas, trexe, kare } = psevtoDom();
  const m = mpesMesa(v3, { canvas, feats, xoros: 0 });
  const yaw0 = m.katastasi().yaw;

  goneas.dispatchEvent(gegonos('pointerdown', { pointerId: 1, button: 0, clientX: 100, clientY: 50 }, canvas));
  const kin = stamatima(gegonos('pointermove', { pointerId: 1, clientX: 150, clientY: 50 }, canvas));
  goneas.dispatchEvent(kin.e);
  goneas.dispatchEvent(gegonos('pointerup', { pointerId: 1 }, canvas));
  assert.ok(m.katastasi().yaw < yaw0, 'σύρσιμο δεξιά ⇒ στροφή δεξιά');
  assert.ok(kin.nai, 'η κίνηση του συρσίματος δεν φτάνει στην πλοήγηση του viewer');
  const allo = stamatima(gegonos('pointerdown', { pointerId: 3, button: 0 }, {}));
  goneas.dispatchEvent(allo.e);
  assert.ok(!allo.nai, 'κλικ σε κουμπί πάνω από το 3D: δεν το «τρώει»');

  const r0 = m.katastasi(), mprosta = [Math.sin(r0.yaw), Math.cos(r0.yaw)];
  goneas.dispatchEvent(gegonos('wheel', { deltaY: -100 }, canvas));
  const r1 = m.katastasi().thesi;
  kontaPin([r1[0] - r0.thesi[0], r1[2] - r0.thesi[2]], [0.5 * mprosta[0], 0.5 * mprosta[1]], 1e-9);

  dv.dispatchEvent(gegonos('keydown', { key: '-' }));
  kontaPin([m.katastasi().thesi[0], m.katastasi().thesi[2]], [r0.thesi[0], r0.thesi[2]], 1e-9);   // «-» = ένα βήμα πίσω, όπως η ροδέλα

  const p = m.katastasi().thesi;
  dv.dispatchEvent(gegonos('keydown', { key: 'w' }));
  kare(1000, 1500);
  const meta = m.katastasi().thesi;
  assert.ok(Math.abs(Math.hypot(meta[0] - p[0], meta[2] - p[2]) - 0.7) < 1e-6, '1,4 μ./s × 0,5 s');
  dv.dispatchEvent(gegonos('keyup', { key: 'w' }));
  kare(2000, 2200);
  dv.dispatchEvent(gegonos('keydown', { key: 'w' }));
  trexe(2300); trexe(5000);
  const kopike = m.katastasi().thesi;
  assert.ok(Math.abs(Math.hypot(kopike[0] - meta[0], kopike[2] - meta[2]) - 0.14) < 1e-6, 'μεγάλο κενό καρέ: έως 0,1 s');
  dv.dispatchEvent(gegonos('keyup', { key: 'w' })); trexe(5050);
  meta.splice(0, 3, ...kopike);
  assert.deepEqual(m.katastasi().thesi, meta, 'αφημένο: στάση');
  dv.dispatchEvent(gegonos('keydown', { key: 'w' }, { tagName: 'INPUT' }));
  kare(3000, 3500);
  assert.deepEqual(m.katastasi().thesi, meta, 'γράφοντας σε πεδίο: τίποτα');

  dv.dispatchEvent(gegonos('keydown', { key: 'Escape' }));
  assert.ok(!m.energo);
  const n = v3.kliseis.length;
  goneas.dispatchEvent(gegonos('wheel', { deltaY: -100 }, canvas));
  dv.dispatchEvent(gegonos('keydown', { key: 'w' })); kare(4000, 4500);
  assert.equal(v3.kliseis.length, n, 'μετά την έξοδο: τίποτα');
  const ex = gegonos('wheel', { deltaY: -100 }, canvas);
  let fage = false; ex.stopPropagation = () => { fage = true; };
  goneas.dispatchEvent(ex);
  assert.ok(!fage, 'μετά την έξοδο: η ροδέλα ξαναπάει στην πλοήγηση (κανένας ακροατής)');
});

test('Κλικ μέσα = επιλογή του viewer (πάτημα / άφημα φτάνουν στον καμβά)· σύρσιμο πάνω από το όριο = ματιά', () => {
  const v3 = psevtoV3(), { goneas, canvas } = psevtoDom();
  // ο «viewer»: επιλογή όπως το epilogi.js (κλικ ≤ 5 px), ακροατές στον καμβά
  const epiloges = [];
  let kato = null;
  canvas.addEventListener('pointerdown', e => { kato = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => { if (kato && Math.hypot(e.clientX - kato[0], e.clientY - kato[1]) <= 5) epiloges.push([e.clientX, e.clientY]); });
  // ο γονέας στέλνει στον καμβά ό,τι δεν σταμάτησε (το δέντρο του DOM, σε μικρογραφία)
  const steile = e => { const r = stamatima(e); goneas.dispatchEvent(e); if (!r.nai) canvas.dispatchEvent(e); return r; };
  const m = mpesMesa(v3, { canvas, feats, xoros: 0 });
  const k0 = m.katastasi(), n0 = v3.kliseis.length;

  // σκέτο κλικ (και τρέμουλο ≤ όριο): περνά στον viewer, η ματιά δεν αλλάζει
  assert.equal(ORIO_KLIK_PX, 5);
  assert.ok(!steile(gegonos('pointerdown', { pointerId: 1, button: 0, clientX: 100, clientY: 50 }, canvas)).nai);
  assert.ok(steile(gegonos('pointermove', { pointerId: 1, clientX: 103, clientY: 53 }, canvas)).nai, 'το τρέμουλο δεν φτάνει στην πλοήγηση');
  assert.ok(!steile(gegonos('pointerup', { pointerId: 1, clientX: 103, clientY: 53 }, canvas)).nai);
  assert.deepEqual(epiloges, [[103, 53]], 'κλικ ⇒ επιλογή στο σημείο');
  assert.equal(m.katastasi().yaw, k0.yaw); assert.equal(m.katastasi().pitch, k0.pitch);
  assert.equal(v3.kliseis.length, n0, 'κλικ: η κάμερα δεν κινείται (το θέμα BCF παίρνει την κάμερα της περιήγησης)');

  // σύρσιμο: ματιά, καμία επιλογή
  steile(gegonos('pointerdown', { pointerId: 2, button: 0, clientX: 100, clientY: 50 }, canvas));
  for (const x of [104, 120, 160]) steile(gegonos('pointermove', { pointerId: 2, clientX: x, clientY: 50 }, canvas));
  steile(gegonos('pointerup', { pointerId: 2, clientX: 160, clientY: 50 }, canvas));
  assert.equal(epiloges.length, 1, 'σύρσιμο: καμία νέα επιλογή');
  assert.ok(Math.abs(m.katastasi().yaw - (k0.yaw - 0.004 * 60)) < 1e-9, 'η στροφή μετρά από το σημείο που πέρασε το όριο… όλο το σύρσιμο: 60 px');
  assert.ok(m.energo);

  // παράμετρος: όριο 20 px ⇒ 15 px είναι ακόμη κλικ
  m.exodos();
  const v = psevtoV3(), D = psevtoDom();
  const m2 = mpesMesa(v, { canvas: D.canvas, feats, xoros: 0, orioKlik: 20 });
  const y2 = m2.katastasi().yaw;
  D.goneas.dispatchEvent(gegonos('pointerdown', { pointerId: 1, button: 0, clientX: 100, clientY: 50 }, D.canvas));
  D.goneas.dispatchEvent(gegonos('pointermove', { pointerId: 1, clientX: 115, clientY: 50 }, D.canvas));
  assert.equal(m2.katastasi().yaw, y2, 'κάτω από το όριο: τίποτα');
  D.goneas.dispatchEvent(gegonos('pointermove', { pointerId: 1, clientX: 125, clientY: 50 }, D.canvas));
  assert.ok(m2.katastasi().yaw < y2, 'πάνω από το όριο: ματιά');
  m2.exodos();
});

test('Ροδέλα προς τα έξω: αρκετά δόντια ⇒ έξοδος όπως το «Έξοδος» (otanVgei, κάμερα πίσω)· μέσα / παύση μηδενίζουν', () => {
  assert.deepEqual({ ...EXODOS_RODELAS }, { dontia: 8, dontiaStoOrio: 3, pausiMs: 800 });
  assert.equal(dontiaRodelas({ deltaY: 100 }), 1);
  assert.equal(dontiaRodelas({ deltaY: 25 }), 0.25, 'touchpad: κλάσμα δοντιού');
  assert.equal(dontiaRodelas({ deltaY: 3, deltaMode: 1 }), 1);
  assert.equal(dontiaRodelas({ deltaY: 900 }), 1, 'έως 1 ανά γεγονός');
  let t = 0;
  // μεγάλη αίθουσα 30 × 40, από τη μέση: τα βήματα πίσω δεν φτάνουν στον τοίχο (εκτός από το C, στο σαλόνι 5 × 5)
  const aithousa = [{ n: 'ΑΙΘΟΥΣΑ', ifc: 'IfcSpace', bb: [0, L, -40, 30, L + 2.9, 0] }];
  const stisimo = (opts = {}) => {
    const v3 = psevtoV3(), D = psevtoDom();
    D.dv.performance = { now: () => t };
    const vgike = [];
    const m = mpesMesa(v3, { canvas: D.canvas, feats: aithousa, xoros: 0, simeio: [10, -20], otanVgei: p => vgike.push(p), ...opts });
    const rodela = (deltaY, n = 1) => { for (let i = 0; i < n; i++) { t += 50; D.goneas.dispatchEvent(gegonos('wheel', { deltaY }, D.canvas)); } };
    return { v3, m, vgike, rodela };
  };

  // 7 δόντια έξω: περπάτημα πίσω, ακόμη μέσα· το 8ο ⇒ έξοδος, ομαλά πίσω στην όψη πριν, το «Έξοδος» κρύβεται (otanVgei)
  const A = stisimo();
  const p0 = A.m.katastasi().thesi;
  A.rodela(100, 1);
  assert.ok(Math.hypot(A.m.katastasi().thesi[0] - p0[0], A.m.katastasi().thesi[2] - p0[2]) > 0.4, 'ένα δόντι έξω = βήμα πίσω');
  A.rodela(100, 6);
  assert.ok(A.m.energo, '7 δόντια: ακόμη μέσα');
  A.rodela(100, 1);
  assert.ok(!A.m.energo, '8 δόντια: έξω');
  assert.equal(A.vgike.length, 1, 'otanVgei μία φορά (η σελίδα κρύβει το «Έξοδος», ξαναδείχνει το ανθρωπάκι)');
  assert.deepEqual(teleytaia(A.v3), { ...A.m.prin, omala: true }, 'η κάμερα γυρίζει ομαλά στην όψη πριν, όπως με το «Έξοδος»');
  assert.equal(mesaEnergo(A.v3), null);

  // ένα δόντι μέσα στη μέση μηδενίζει το μέτρημα· το ίδιο μια παύση
  const B = stisimo();
  B.rodela(100, 5); B.rodela(-100, 1); B.rodela(100, 7);
  assert.ok(B.m.energo, 'μέσα στη μέση: από την αρχή');
  t += EXODOS_RODELAS.pausiMs + 1; B.rodela(100, 7);
  assert.ok(B.m.energo, 'παύση: από την αρχή');
  B.rodela(100, 1);
  assert.ok(!B.m.energo);

  // στο όριο (το βήμα πίσω δεν προχωρά): αρκούν 3 δόντια
  const C = stisimo({ feats });
  for (let i = 0; i < 40 && C.m.energo; i++) C.m.vima(-0.5);   // πίσω ως τον τοίχο
  t += 1000;
  C.rodela(100, 2);
  assert.ok(C.m.energo, '2 δόντια στο όριο: ακόμη μέσα');
  C.rodela(100, 1);
  assert.ok(!C.m.energo, '3 δόντια στο όριο: έξω');

  // παράμετρος: dontia 2
  const P = stisimo({ exodosRodelas: { dontia: 2 } });
  t += 1000; P.rodela(100, 1);
  assert.ok(P.m.energo);
  P.rodela(100, 1);
  assert.ok(!P.m.energo, 'όριο ως παράμετρος');
  // touchpad: 4 γεγονότα των 25 px = 1 δόντι
  const T = stisimo({ exodosRodelas: { dontia: 1 } });
  t += 1000; T.rodela(25, 3);
  assert.ok(T.m.energo);
  T.rodela(25, 1);
  assert.ok(!T.m.energo);
});

test('κουμπιά οθόνης (κινητό): pata', () => {
  const v3 = psevtoV3(), { canvas, trexe, kare } = psevtoDom();
  const m = mpesMesa(v3, { canvas, feats, xoros: 0 });
  const p = m.katastasi().thesi;
  m.pata('dexia', true); kare(0, 1000);
  m.pata('dexia', false); trexe(1100);
  const q = m.katastasi().thesi;
  kontaPin([q[0] - p[0], q[2] - p[2]], [0, 1.4], 1e-6);   // κοιτάς +Χ: δεξιά = +Ζ, 1,4 μ. σε 1 s
});

function kameraPano() {
  const c = new THREE.PerspectiveCamera(60, 2, 0.1, 100);
  c.position.set(4.6, 30, -5.5); c.up.set(0, 0, -1); c.lookAt(4.6, 0, -5.5); c.updateMatrixWorld(); c.updateProjectionMatrix();
  return { eswteriko: { camera: c } };
}

test('από οθόνη: ο χώρος κάτω από το σημείο και το σημείο στο δάπεδο', () => {
  const { canvas } = psevtoDom();
  const v = kameraPano();
  const kentro = xorosApoOthoni(v, canvas, 100, 50, feats);
  assert.equal(kentro.i, 0, 'κέντρο οθόνης = x 4,6: σαλόνι (ο χώρος του υπογείου είναι πιο κάτω)');
  kontaPin(kentro.simeio, [4.6, -5.5], 1e-6);
  const dexia = xorosApoOthoni(v, canvas, 104, 50, feats);
  assert.equal(dexia.i, 1, 'λίγο δεξιά: υπνοδωμάτιο');
  // το σημείο είναι εκεί που η ακτίνα φτάνει στο δάπεδο (y = 6, απόσταση 24), όχι στο πάνω του κουτιού
  assert.ok(Math.abs(dexia.simeio[0] - (4.6 + 0.04 * 24 * 2 * Math.tan(Math.PI / 6))) < 1e-6);
  assert.equal(xorosApoOthoni({}, canvas, 100, 50, feats), null);
});

test('ανθρωπάκι: σύρσιμο και άφημα πάνω στο 3D ⇒ μέσα, στο σημείο· αλλού ⇒ τίποτα', () => {
  const { canvas, egg } = psevtoDom();
  const v3 = Object.assign(psevtoV3(), kameraPano());
  const lavi = Object.assign(new EventTarget(), { setPointerCapture() {} });
  let mpike = null;
  const aposyndese = anthropaki(v3, { lavi, canvas, feats: () => feats, otanMpei: a => { mpike = a; } });
  egg.elementFromPoint = () => lavi;
  lavi.dispatchEvent(gegonos('pointerdown', { pointerId: 1, button: 0 }));
  lavi.dispatchEvent(gegonos('pointerup', { pointerId: 1, clientX: 100, clientY: 50 }));
  assert.equal(mpike, null);
  egg.elementFromPoint = () => canvas;
  lavi.dispatchEvent(gegonos('pointerdown', { pointerId: 2, button: 0 }));
  lavi.dispatchEvent(gegonos('pointerup', { pointerId: 2, clientX: 100, clientY: 50 }));
  assert.equal(mpike.xoros, 0);
  kontaPin([mpike.katastasi().thesi[0], mpike.katastasi().thesi[2]], [4.6, -5.5], 1e-6);
  mpike.exodos(); mpike = null;
  aposyndese();
  lavi.dispatchEvent(gegonos('pointerdown', { pointerId: 3, button: 0 }));
  lavi.dispatchEvent(gegonos('pointerup', { pointerId: 3, clientX: 100, clientY: 50 }));
  assert.equal(mpike, null, 'μετά την αποσύνδεση: τίποτα');
});

test('ανθρωπάκι: άφημα χωρίς pointer capture (το pointerup πάει στον καμβά) ⇒ το πιάνει το έγγραφο, μία φορά', () => {
  const { canvas, egg } = psevtoDom();
  const eggET = Object.assign(new EventTarget(), egg);
  canvas.ownerDocument = eggET;
  const v3 = Object.assign(psevtoV3(), kameraPano());
  const lavi = Object.assign(new EventTarget(), { setPointerCapture() {} });
  const mpikan = [];
  const aposyndese = anthropaki(v3, { lavi, canvas, feats: () => feats, otanMpei: a => mpikan.push(a) });
  eggET.dispatchEvent(gegonos('pointerup', { pointerId: 9, clientX: 100, clientY: 50 }));
  assert.equal(mpikan.length, 0, 'χωρίς πάτημα στο ανθρωπάκι: τίποτα');
  lavi.dispatchEvent(gegonos('pointerdown', { pointerId: 4, button: 0 }));
  eggET.dispatchEvent(gegonos('pointerup', { pointerId: 5, clientX: 100, clientY: 50 }));
  assert.equal(mpikan.length, 0, 'άλλος δείκτης');
  eggET.dispatchEvent(gegonos('pointerup', { pointerId: 4, clientX: 100, clientY: 50 }));
  assert.equal(mpikan.length, 1, 'μπήκε από το pointerup του εγγράφου');
  lavi.dispatchEvent(gegonos('pointerup', { pointerId: 4, clientX: 100, clientY: 50 }));
  assert.equal(mpikan.length, 1, 'όχι δεύτερη φορά');
  assert.equal(mpikan[0].xoros, 0);
  mpikan[0].exodos();
  aposyndese();
});

// ΑΝΘΡ-ΣΥΡΣΗ: DOM με createElement, για το εικονίδιο που ακολουθεί τον δείκτη
function domSyrsis() {
  const d = psevtoDom();
  const eggET = Object.assign(new EventTarget(), d.egg);
  d.canvas.ownerDocument = eggET;
  const mpikan = [], afairethikan = [];
  let kato = d.canvas;
  eggET.elementFromPoint = () => kato;
  eggET.documentElement = { style: { cursor: '' } };
  eggET.body = { paidia: [], append(x) { this.paidia.push(x); } };
  eggET.createElement = () => ({
    className: '', textContent: '', style: {}, dataset: {}, attr: {}, offsetWidth: 0,
    setAttribute(k, v) { this.attr[k] = v; }, remove() { afairethikan.push(this); },
  });
  const lavi = Object.assign(new EventTarget(), {
    textContent: '🚶', style: { cursor: 'grab' }, classList: { add() {}, remove() {} }, setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 170, top: 80, width: 20, height: 20 }),
  });
  return { ...d, egg: eggET, lavi, mpikan, afairethikan, valeKato: x => { kato = x; } };
}
const thesiFantasmatos = (f, m = ENDEIXI_SYRSIS.megethos) => [parseFloat(f.style.left) + m / 2, parseFloat(f.style.top) + m / 2];

test('ΑΝΘΡ-ΣΥΡΣΗ: όσο σέρνεις το εικονίδιο ακολουθεί τον δείκτη, grabbing, ένδειξη έγκυρο / άκυρο, άφημα ⇒ μέσα', () => {
  const D = domSyrsis();
  const v3 = Object.assign(psevtoV3(), kameraPano());
  const aposyndese = anthropaki(v3, { lavi: D.lavi, canvas: D.canvas, feats: () => feats, otanMpei: a => D.mpikan.push(a) });
  D.valeKato(D.lavi);
  D.lavi.dispatchEvent(gegonos('pointerdown', { pointerId: 1, button: 0, clientX: 180, clientY: 90 }));
  const f = D.egg.body.paidia[0];
  assert.ok(f, 'το εικονίδιο της σύρσης μπήκε στη σελίδα');
  assert.equal(f.className, 'v3-mesa-fantasma');
  assert.equal(f.textContent, '🚶');
  assert.equal(f.style.pointerEvents, 'none', 'δεν κρύβει τον καμβά από το elementFromPoint');
  assert.equal(f.style.position, 'fixed');
  kontaPin(thesiFantasmatos(f), [180, 90]);
  assert.equal(f.dataset.egkyro, 'false', 'πάνω από το κουμπί: άκυρο');
  assert.equal(f.style.borderColor, ENDEIXI_SYRSIS.xromaAkyro);
  assert.equal(D.egg.documentElement.style.cursor, 'grabbing');
  assert.equal(D.lavi.style.cursor, 'grabbing');

  // κίνηση (στο έγγραφο: χωρίς capture) πάνω από χώρο του 3D ⇒ η θέση αμέσως, η ένδειξη στο επόμενο καρέ
  D.valeKato(D.canvas);
  for (const [x, y] of [[150, 80], [120, 60], [100, 50]]) {
    D.egg.dispatchEvent(gegonos('pointermove', { pointerId: 1, clientX: x, clientY: y }));
    kontaPin(thesiFantasmatos(f), [x, y]);
  }
  assert.equal(D.raf.length, 1, 'ένας έλεγχος στόχου ανά καρέ');
  D.trexe(0);
  assert.equal(f.dataset.egkyro, 'true');
  assert.equal(f.style.borderColor, ENDEIXI_SYRSIS.xromaEgkyro);
  assert.equal(f.style.opacity, '1');

  // καμβάς αλλά όχι χώρος (γωνία της όψης) ⇒ άκυρο· κίνηση άλλου δείκτη ⇒ αγνοείται
  D.lavi.dispatchEvent(gegonos('pointermove', { pointerId: 1, clientX: 1, clientY: 1 }));
  D.trexe(16);
  assert.equal(f.dataset.egkyro, 'false');
  assert.equal(f.style.opacity, String(ENDEIXI_SYRSIS.diafaneiaAkyro));
  D.egg.dispatchEvent(gegonos('pointermove', { pointerId: 7, clientX: 50, clientY: 50 }));
  kontaPin(thesiFantasmatos(f), [1, 1]);

  D.lavi.dispatchEvent(gegonos('pointermove', { pointerId: 1, clientX: 100, clientY: 50 }));
  D.lavi.dispatchEvent(gegonos('pointerup', { pointerId: 1, clientX: 100, clientY: 50 }));
  assert.equal(D.mpikan.length, 1, 'έγκυρο άφημα ⇒ μέσα');
  assert.equal(D.mpikan[0].xoros, 0);
  assert.deepEqual(D.afairethikan, [f], 'το εικονίδιο της σύρσης φεύγει');
  assert.equal(D.raf.length, 0, 'ο εκκρεμής έλεγχος ακυρώθηκε');
  assert.equal(D.egg.documentElement.style.cursor, '');
  assert.equal(D.lavi.style.cursor, 'grab', 'ο δείκτης του κουμπιού όπως πριν');
  D.mpikan[0].exodos();
  aposyndese();
});

test('ΑΝΘΡ-ΣΥΡΣΗ: άκυρο άφημα ⇒ τίποτα, το εικονίδιο γυρίζει στο κουμπί και σβήνει· αφή· παράμετροι', async () => {
  const D = domSyrsis();
  const v3 = Object.assign(psevtoV3(), kameraPano());
  const aposyndese = anthropaki(v3, { lavi: D.lavi, canvas: D.canvas, feats: () => feats, otanMpei: a => D.mpikan.push(a),
    endeixi: { megethos: 60, xromaEgkyro: '#00aa00', epistrofiMs: 30 } });
  // αφή (pointerType touch): ίδια ροή
  D.lavi.dispatchEvent(gegonos('pointerdown', { pointerId: 3, pointerType: 'touch', button: 0, clientX: 100, clientY: 50 }));
  const f = D.egg.body.paidia[0];
  assert.equal(f.style.width, '60px');
  kontaPin(thesiFantasmatos(f, 60), [100, 50]);
  assert.equal(f.dataset.egkyro, 'true', 'η πρώτη ένδειξη αμέσως');
  assert.equal(f.style.borderColor, '#00aa00');
  D.egg.dispatchEvent(gegonos('pointermove', { pointerId: 3, pointerType: 'touch', clientX: 1, clientY: 1 }));
  kontaPin(thesiFantasmatos(f, 60), [1, 1]);
  D.egg.dispatchEvent(gegonos('pointerup', { pointerId: 3, pointerType: 'touch', clientX: 1, clientY: 1 }));
  assert.equal(D.mpikan.length, 0, 'άκυρο άφημα: δεν μπαίνει');
  kontaPin(thesiFantasmatos(f, 60), [180, 90]);   // πίσω στο κέντρο του κουμπιού
  assert.equal(f.style.opacity, '0');
  assert.match(f.style.transition, /30ms/);
  assert.deepEqual(D.afairethikan, [], 'σβήνει μετά την κίνηση επιστροφής');
  await new Promise(r => setTimeout(r, 80));
  assert.deepEqual(D.afairethikan, [f]);

  // pointercancel ⇒ καμία είσοδος, κι ας είναι πάνω από χώρο
  D.lavi.dispatchEvent(gegonos('pointerdown', { pointerId: 4, button: 0, clientX: 100, clientY: 50 }));
  D.lavi.dispatchEvent(gegonos('pointercancel', { pointerId: 4, clientX: 100, clientY: 50 }));
  assert.equal(D.mpikan.length, 0);
  // αποσύνδεση στη μέση της σύρσης ⇒ το εικονίδιο φεύγει, ο δείκτης επανέρχεται
  D.lavi.dispatchEvent(gegonos('pointerdown', { pointerId: 5, button: 0, clientX: 100, clientY: 50 }));
  const g = D.egg.body.paidia.at(-1);
  aposyndese();
  assert.ok(D.afairethikan.includes(g));
  assert.equal(D.egg.documentElement.style.cursor, '');
  // δεξί κουμπί ⇒ καμία σύρση
  const plithos = D.egg.body.paidia.length;
  const D2 = domSyrsis();
  const off2 = anthropaki(v3, { lavi: D2.lavi, canvas: D2.canvas, feats: () => feats });
  D2.lavi.dispatchEvent(gegonos('pointerdown', { pointerId: 6, button: 2, clientX: 100, clientY: 50 }));
  assert.equal(D2.egg.body.paidia.length, 0);
  off2();
  assert.ok(plithos >= 3);
});

test('export από το index.js', () => {
  for (const k of ['mpesMesa', 'anthropaki', 'megistosXoros', 'xorosApoOthoni', 'mesaEnergo']) assert.equal(typeof index[k], 'function', k);
  assert.equal(index.YPSOS_MATIOU, 1.7);
});

test('φάση 3: τοίχοι σταματούν το περπάτημα, οι πόρτες το αφήνουν· χωρίς τοίχους ισχύει το παλιό όριο', () => {
  const xoroi = [feats[0].bb, feats[1].bb];
  const toixos = { n: 'ΤΟΙΧΟΣ', ifc: 'IfcWallStandardCase', bb: [5, L, -8, 5.2, L + 2.9, -3] };   // κοινός τοίχος x 5…5,2
  const porta = { n: 'ΠΟΡΤΑ', ifc: 'IfcDoor', bb: [4.95, L, -6, 5.25, L + 2.1, -5.1] };
  const gamma = { n: 'ΓΩΝΙΑΚΟΣ', ifc: 'IfcWall', bb: [0, L, -8, 3, L + 2.9, -5] };            // κουτί Γ: πλευρές > 0,6 μ. ⇒ αγνοείται
  const parathyro = { n: 'ΥΠΕΡΘΥΡΟ', ifc: 'IfcWall', bb: [6, L + 2.2, -8, 6.2, L + 2.9, -4] };  // πάνω από το σώμα ⇒ αγνοείται
  const e = empodiaApoFeats([...feats, toixos, porta, gamma, parathyro], L);
  assert.equal(e.toixoi.length, 1); assert.equal(e.portes.length, 1);
  assert.ok(stonToixo(5.1, -7, e) && !stonToixo(5.1, -5.5, e), 'η πόρτα ανοίγει το πέρασμα, ο τοίχος όχι');
  assert.ok(!stonToixo(4.7, -7, e) && stonToixo(4.85, -7, e), 'το σώμα (0,2 μ.) μένει μακριά από τον τοίχο');
  assert.ok(!epitrepetai(5.1, -7, xoroi, PERITHORIO, e) && epitrepetai(5.1, -5.5, xoroi, PERITHORIO, e));
  assert.ok(epitrepetai(5.1, -7, xoroi), 'χωρίς εμπόδια: παλιά συμπεριφορά');
  assert.deepEqual(kinise(4.5, -7, 2, 0, xoroi, PERITHORIO, e), [4.5, -7], 'κάθετα στον τοίχο: στάση');
  assert.deepEqual(kinise(4.5, -7, 2, 0.5, xoroi, PERITHORIO, e), [4.5, -6.5], 'λοξά: ολίσθηση κατά μήκος του τοίχου');
  assert.deepEqual(kinise(4.5, -5.5, 2, 0, xoroi, PERITHORIO, e), [6.5, -5.5], 'από την πόρτα περνά');
  assert.deepEqual(empodiaApoFeats(feats, L), { toixoi: [], portes: [] });
  assert.deepEqual(empodiaApoFeats(null, L), { toixoi: [], portes: [] });
});

test('Ύψος ματιού: προεπιλογή 1,70· ?matia= από το URL· εκτός ορίων ⇒ κόβεται· όρια παράμετροι', () => {
  assert.equal(YPSOS_MATIOU, 1.7);
  assert.deepEqual({ ...ORIA_MATIOU }, { min: 0.9, max: 2.0 });
  assert.equal(ypsosApoUrl(''), 1.7, 'χωρίς ?matia= ⇒ προεπιλογή');
  assert.equal(ypsosApoUrl(undefined), 1.7);
  assert.equal(ypsosApoUrl('?orofos=2&matia=1.10'), 1.1);
  assert.equal(ypsosApoUrl('?matia=1,25'), 1.25, 'και με κόμμα');
  assert.equal(ypsosApoUrl('?matia=0.3'), 0.9, 'κάτω από το όριο ⇒ 0,90');
  assert.equal(ypsosApoUrl('?matia=5'), 2.0, 'πάνω από το όριο ⇒ 2,00');
  assert.equal(ypsosApoUrl('?matia=abc'), 1.7, 'άκυρο ⇒ προεπιλογή');
  assert.equal(ypsosApoUrl('?matia='), 1.7);
  assert.equal(ypsosApoUrl('?matia=0.5', { min: 0.4, max: 3 }), 0.5, 'όρια ως παράμετρος');
  assert.equal(kopseYpsos(2.5, { min: 1, max: 2.2 }), 2.2);
  assert.equal(urlMeYpsos('?orofos=2&matia=1.6', 1.1), '?orofos=2&matia=1.10');
  assert.equal(urlMeYpsos('', 1.7), '?matia=1.70');
  assert.equal(yMatiou([0, L, 0, 1, L + 1.5, 1], 2), L + 1.4, 'ποτέ πάνω από το ταβάνι');
});

test('Ύψος ματιού: η αλλαγή όσο είσαι μέσα μετακινεί την κάμερα στο νέο ύψος (ίδια θέση και ματιά)', () => {
  const v3 = psevtoV3();
  const m = mpesMesa(v3, { feats, xoros: 0, ypsos: 1.2 });
  const dapedo = feats[0].bb[1];
  assert.ok(Math.abs(teleytaia(v3).thesi[1] - (dapedo + 1.2)) < 1e-9, 'το ύψος της εισόδου');
  m.kita(0.3, 0.1);
  const prin = m.katastasi();
  const y = m.orisYpsos(1.9);
  const k = teleytaia(v3);
  assert.ok(Math.abs(y - (dapedo + 1.9)) < 1e-9);
  kontaPin(k.thesi, [prin.thesi[0], dapedo + 1.9, prin.thesi[2]]);
  assert.equal(m.katastasi().ypsos, 1.9);
  assert.equal(m.katastasi().yaw, prin.yaw); assert.equal(m.katastasi().pitch, prin.pitch);
  assert.ok(Math.abs((k.stoxos[1] - k.thesi[1]) - 2 * Math.sin(prin.pitch)) < 1e-9, 'η ματιά δεν αλλάζει');
  m.vima(0.5);
  assert.ok(Math.abs(teleytaia(v3).thesi[1] - (dapedo + 1.9)) < 1e-9, 'το βήμα κρατά το νέο ύψος');
  m.exodos();
  const n = v3.kliseis.length;
  m.orisYpsos(1.0);
  assert.equal(v3.kliseis.length, n, 'έξω: τίποτα');
});

// --- ΟΥΡΑ-02: κλείδωμα δείκτη, όπως τα PointerLockControls του three.js
function psevtoDomKleidoma() {
  const D = psevtoDom();
  const egg = Object.assign(new EventTarget(), D.egg, {
    pointerLockElement: null, exits: 0,
    exitPointerLock() { this.exits++; this.pointerLockElement = null; this.dispatchEvent(new Event('pointerlockchange')); },
  });
  let aitimata = 0;
  Object.assign(D.canvas, {
    ownerDocument: egg,
    requestPointerLock() { aitimata++; egg.pointerLockElement = D.canvas; egg.dispatchEvent(new Event('pointerlockchange')); },
  });
  return { ...D, egg, aitimata: () => aitimata };
}

test('Κλείδωμα δείκτη: διπλό κλικ κλειδώνει, το ποντίκι γυρίζει τη ματιά χωρίς σύρσιμο, Esc ξεκλειδώνει, δεύτερο Esc βγάζει', () => {
  const v3 = psevtoV3(), D = psevtoDomKleidoma();
  const m = mpesMesa(v3, { canvas: D.canvas, feats, xoros: 0 });
  assert.equal(m.klidomeno, false);

  D.goneas.dispatchEvent(gegonos('dblclick', {}, {}));
  assert.equal(D.aitimata(), 0, 'διπλό κλικ σε κουμπί πάνω από το 3D: τίποτα');
  D.goneas.dispatchEvent(gegonos('dblclick', {}, D.canvas));
  assert.equal(D.aitimata(), 1);
  assert.equal(m.klidomeno, true);

  const { yaw: yaw0, pitch: pitch0 } = m.katastasi();
  const kin = stamatima(gegonos('pointermove', { pointerId: 1, movementX: 50, movementY: -25 }, D.canvas));
  D.goneas.dispatchEvent(kin.e);
  assert.ok(Math.abs(m.katastasi().yaw - (yaw0 - 50 * 0.004)) < 1e-9, 'κίνηση δεξιά ⇒ στροφή δεξιά, χωρίς πάτημα');
  assert.ok(m.katastasi().pitch > pitch0, 'κίνηση πάνω ⇒ ματιά πάνω');
  assert.ok(kin.nai, 'η κίνηση δεν φτάνει στην πλοήγηση του viewer');
  const kato = stamatima(gegonos('pointerdown', { pointerId: 1, button: 0, clientX: 100, clientY: 50 }, D.canvas));
  D.goneas.dispatchEvent(kato.e);
  assert.ok(!kato.nai && !kato.e.defaultPrevented, 'κλειδωμένο: το κλικ πάει στον viewer (επιλογή)');

  D.dv.dispatchEvent(gegonos('keydown', { key: 'Escape' }));
  assert.equal(D.egg.exits, 1);
  assert.equal(m.klidomeno, false);
  assert.ok(m.energo, 'το πρώτο Esc μόνο ξεκλειδώνει');
  D.dv.dispatchEvent(gegonos('keydown', { key: 'Escape' }));
  assert.ok(m.energo, 'Esc αμέσως μετά το ξεκλείδωμα: το ίδιο πάτημα (ο browser το στέλνει και στη σελίδα)');

  // ο browser ξεκλείδωσε μόνος του (π.χ. Esc που δεν έφτασε στη σελίδα): ίδια συμπεριφορά
  D.goneas.dispatchEvent(gegonos('dblclick', {}, D.canvas));
  assert.equal(m.klidomeno, true);
  D.egg.pointerLockElement = null; D.egg.dispatchEvent(new Event('pointerlockchange'));
  assert.equal(m.klidomeno, false);
  assert.ok(m.energo);
});

test('Κλείδωμα δείκτη: έξοδος ξεκλειδώνει, μετά την έξοδο κανένας ακροατής, kleidoma: false ⇒ καθόλου', async () => {
  const v3 = psevtoV3(), D = psevtoDomKleidoma();
  const m = mpesMesa(v3, { canvas: D.canvas, feats, xoros: 0 });
  D.goneas.dispatchEvent(gegonos('dblclick', {}, D.canvas));
  m.exodos();
  assert.equal(D.egg.exits, 1, 'η έξοδος αφήνει τον δείκτη ελεύθερο');
  assert.equal(m.klidomeno, false);
  D.goneas.dispatchEvent(gegonos('dblclick', {}, D.canvas));
  assert.equal(D.aitimata(), 1, 'μετά την έξοδο το διπλό κλικ ανήκει ξανά στη σελίδα');

  const v = psevtoV3(), E = psevtoDomKleidoma();
  const m2 = mpesMesa(v, { canvas: E.canvas, feats, xoros: 0, kleidoma: false });
  E.goneas.dispatchEvent(gegonos('dblclick', {}, E.canvas));
  assert.equal(E.aitimata(), 0);
  assert.equal(m2.klidomeno, false);

  // ο browser αρνείται (Promise που απορρίπτεται): κανένα σφάλμα, μένει το σύρσιμο
  const w = psevtoV3(), F = psevtoDom();
  let klisi = 0;
  Object.assign(F.canvas, { ownerDocument: Object.assign(new EventTarget(), F.egg), requestPointerLock: () => { klisi++; return Promise.reject(new Error('όχι')); } });
  const m3 = mpesMesa(w, { canvas: F.canvas, feats, xoros: 0 });
  F.goneas.dispatchEvent(gegonos('dblclick', {}, F.canvas));
  await new Promise(r => setTimeout(r, 0));
  assert.equal(klisi, 1);
  assert.equal(m3.klidomeno, false);
  m3.exodos();
});

// Η ακτίνα επιλογής, όσο ο δείκτης είναι κλειδωμένος, πάει πάντα από το κέντρο του καμβά
test('ypologismosNdc: κλειδωμένο ⇒ πάντα κέντρο (0, 0) όσο κι αν είναι παγωμένο το clientX/clientY· ξεκλείδωτο ⇒ ίδιο με πριν', () => {
  const D = psevtoDomKleidoma();
  assert.deepEqual(ypologismosNdc(D.canvas, 150, 20), [0.5, 0.6], 'ξεκλείδωτο: κανονικός υπολογισμός per-pixel');

  D.canvas.requestPointerLock();
  assert.equal(D.egg.pointerLockElement, D.canvas);
  assert.deepEqual(ypologismosNdc(D.canvas, 150, 20), [0, 0], 'κλειδωμένο: πάντα το κέντρο, ό,τι clientX/clientY κι αν δοθεί (παγωμένο)');
  assert.deepEqual(ypologismosNdc(D.canvas, 0, 0), [0, 0], 'κλειδωμένο: το ίδιο και με άλλα clientX/clientY');

  D.egg.exitPointerLock();
  assert.deepEqual(ypologismosNdc(D.canvas, 150, 20), [0.5, 0.6], 'μετά το ξεκλείδωμα: ξανά ο κανονικός υπολογισμός');
});

test('KLEIDOMA_DEIKTI στο πακέτο', async () => {
  const { KLEIDOMA_DEIKTI } = await import('../../public/v3/mesa.js');
  assert.ok(Object.isFrozen(KLEIDOMA_DEIKTI) && KLEIDOMA_DEIKTI.esc_ms > 0);
});

// Σταυρόνημα στο κέντρο + υπενθύμιση «Esc», μόνο όσο ο δείκτης είναι κλειδωμένος
function psevtoDomKleidomaMeDom() {
  const D = psevtoDomKleidoma();
  const afairethikan = [];
  const paidia = [];
  D.egg.createElement = () => ({
    style: {}, textContent: '', attr: {},
    setAttribute(k, v) { this.attr[k] = v; },
    append(...p) { this.paidia = (this.paidia ?? []).concat(p); },
    remove() { afairethikan.push(this); },
  });
  D.goneas.append = (...els) => paidia.push(...els);
  return { ...D, paidia, afairethikan };
}

test('Σταυρόνημα + υπενθύμιση Esc: κρυφά αρχικά, εμφανίζονται στο κλείδωμα, κρύβονται στο ξεκλείδωμα, φεύγουν στην έξοδο', () => {
  const v3 = psevtoV3(), D = psevtoDomKleidomaMeDom();
  const m = mpesMesa(v3, { canvas: D.canvas, feats, xoros: 0 });
  assert.equal(D.paidia.length, 2, 'μπήκαν το σταυρόνημα και η υπενθύμιση');
  const [stayronima, ypodeixi] = D.paidia;
  assert.equal(stayronima.attr['aria-hidden'], 'true');
  assert.equal(ypodeixi.textContent, 'Esc: ελευθερώνει τον δείκτη');
  assert.equal(stayronima.style.display, 'none', 'κρυφό πριν το κλείδωμα');
  assert.equal(ypodeixi.style.display, 'none');

  D.goneas.dispatchEvent(gegonos('dblclick', {}, D.canvas));
  assert.equal(m.klidomeno, true);
  assert.equal(stayronima.style.display, 'block', 'εμφανίζεται με το κλείδωμα');
  assert.equal(ypodeixi.style.display, 'block');

  D.egg.exitPointerLock();
  assert.equal(m.klidomeno, false);
  assert.equal(stayronima.style.display, 'none', 'κρύβεται με το ξεκλείδωμα');
  assert.equal(ypodeixi.style.display, 'none');

  m.exodos();
  assert.deepEqual(D.afairethikan, [stayronima, ypodeixi], 'φεύγουν και τα δύο στην έξοδο');
});
