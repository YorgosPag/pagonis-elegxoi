// 3D-ΕΛΑΦ-01 (ADR-0036): η προστασία της κίνησης (ακμές, κουφώματα και κάγκελα κρύβονται όσο κινείται η εικόνα) ανάβει ΚΑΙ στα
// πιο αργά μηχανήματα, δεν ανάβει από ένα κόλλημα, από παύση ή από αραιά γεγονότα, και η πλήρης εικόνα γυρίζει πάντα.
// Ψεύτικο ρολόι και ψεύτικη κάμερα: το αποτέλεσμα δεν εξαρτάται από την ταχύτητα του υπολογιστή που τρέχει το τεστ.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { V3 } from './v3_three.mjs';

const THREE = await import('three');
const { apodosi } = await import('../../public/v3/apodosi.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');
const { prosarmogiPoiotitas } = await import('../../public/v3/realistiki.js');
const neo = () => import('../../public/v3/prostasia_kinisis.js');   // μέσα στα τεστ: με τον παλιό κώδικα κοκκινίζουν μόνο όσα το θέλουν

/**
 * Ο βρόχος του πυρήνα με ψεύτικο ρολόι. Κάθε καρέ κρατά `ms`: το επόμενο requestAnimationFrame έρχεται τόσο μετά, και ως τότε
 * υπάρχει καρέ σε αναμονή (perimeneiKare). Όταν κανείς δεν ζητά άλλο καρέ, ο πυρήνας στέλνει έναν σφυγμό (sfygmos).
 */
function mixani(t, { ploigisi = null, parametroi, meKamera = true, eggrafo = null } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const ev = new Gegonota(), gegonota = [], allages = [];
  let ora = 1000, ekkremei = false, anoixto = 0;
  const ctx = {
    ev, parametroi, ploigisi, orofos: '1', leitourgia: 'all', elafry: false, xorisAkmes: false, info: { calls: 1, triangles: 3 },
    camera: meKamera ? new THREE.PerspectiveCamera() : undefined, canvas: { ownerDocument: eggrafo }, anaFortosi: [],
    renderer: { getContext: () => ({}), getPixelRatio: () => 1 },
    emfanisi: { efarmogi() {} }, oratotitaEpipedon() {}, megethos() {}, zitaSxediasi() {},
    perimeneiKare: () => ekkremei,
  };
  const a = apodosi(ctx);
  ev.on('apodosi', st => gegonota.push(st));
  ev.on('elafry', on => allages.push(on));
  // σε μικρά βήματα: χρονοδιακόπτης που ξαναστήνεται μέσα στο callback του μετρά από τη δική του ώρα
  const perna = ms => { for (let m = ms; m > 0; m -= 10) { t.mock.timers.tick(Math.min(10, m)); ora += Math.min(10, m); } };
  const m = {
    ctx, a, gegonota, allages, perna,
    get ora() { return ora; },
    /** Ένα καρέ. kounise: άλλαξε η κάμερα· apo: πόσα ms κράτησε το προηγούμενο (περνούν τώρα). */
    kare({ kounise = true, apo = anoixto } = {}) {
      if (apo) { ekkremei = true; perna(apo); ekkremei = false; }
      if (kounise && ctx.camera) ctx.camera.position.x += 0.5;
      a.katagrafi(ora, 5);
      anoixto = 0;
    },
    /** n συνεχόμενα καρέ των `ms`. Επιστρέφει σε ποιο καρέ (1…n) άναψε ολόκληρη η προστασία, ή 0. */
    kinisi(n, ms, r = {}) {
      let pote = 0;
      for (let i = 1; i <= n; i++) { m.kare({ ...r, apo: anoixto || (i > 1 ? ms : 0) }); if (!pote && ctx.elafry && ctx.xorisAkmes) pote = i; }
      anoixto = ms;
      return pote;
    },
    /** Κανείς δεν ζητά άλλο καρέ: ο σφυγμός έρχεται όταν τελειώσει το τελευταίο, και μετά περνούν `ms`. */
    stasi(ms = 0) {
      if (anoixto) { ekkremei = true; perna(anoixto); ekkremei = false; anoixto = 0; a.sfygmos?.(ora); }
      if (ms) perna(ms);
    },
    katastasi: () => [ctx.xorisAkmes, ctx.elafry],
  };
  t.after(() => a.katastrofi());
  return m;
}
const KRYFA = [true, true], PLIRIS = [false, false];

// --- ανάβει, όσο αργό κι αν είναι το μηχάνημα
for (const ms of [80, 121, 200, 500, 1500]) {
  test(`καρέ των ${ms} ms: ακμές, κουφώματα και κάγκελα κρύβονται στο 4ο καρέ της κίνησης`, t => {
    const m = mixani(t);
    assert.equal(m.kinisi(12, ms), 4);
    assert.deepEqual(m.katastasi(), KRYFA);
    m.stasi(5000);
    assert.deepEqual(m.katastasi(), PLIRIS, 'σταμάτησε: η πλήρης εικόνα');
  });
}

test('καρέ των 50 ms: οι κανόνες που υπήρχαν, στα ίδια καρέ (ακμές στο 11ο, κουφώματα στο 21ο)', t => {
  const m = mixani(t);
  m.kinisi(10, 50); assert.deepEqual(m.katastasi(), PLIRIS);
  m.kinisi(1, 50); assert.deepEqual(m.katastasi(), [true, false]);
  m.kinisi(9, 50); assert.deepEqual(m.katastasi(), [true, false]);
  m.kinisi(1, 50); assert.deepEqual(m.katastasi(), KRYFA);
});

test('γρήγορο μηχάνημα (17 ms): τίποτα δεν κρύβεται ποτέ', t => {
  const m = mixani(t);
  assert.equal(m.kinisi(400, 17), 0);
  assert.deepEqual([m.katastasi(), m.allages], [PLIRIS, []]);
});

test('σελίδα με τον παλιό πυρήνα (χωρίς σφυγμό και αναμονή καρέ): ανάβει και εκεί, και στα 500 ms', t => {
  for (const ms of [121, 500]) {
    const m = mixani(t);
    delete m.ctx.perimeneiKare;
    assert.equal(m.kinisi(8, ms), 4, `${ms} ms`);
    t.mock.timers.reset();
  }
});

// --- δεν ανάβει χωρίς λόγο
for (const kollima of [100, 400, 3000]) {
  test(`γρήγορο μηχάνημα, ένα κόλλημα των ${kollima} ms: ούτε τώρα ούτε στην επόμενη κίνηση κρύβεται κάτι`, t => {
    const m = mixani(t), telos = [];
    for (let i = 0; i < 90; i++) { m.kare({ apo: i === 40 ? kollima : 17 }); telos.push(...m.katastasi()); }
    m.stasi(1000);
    m.kinisi(60, 17); telos.push(...m.katastasi());
    assert.ok(telos.every(x => x === false), 'καμία στιγμή χωρίς ακμές ή κουφώματα');
    const pros = prosarmogiPoiotitas('ypsili');
    // η «Ρεαλιστική» δεν ανεβάζει ποτέ ξανά την ποιότητα: ένα κόλλημα δεν πρέπει να την κατεβάσει
    assert.deepEqual(m.gegonota.map(st => pros.metrisi({ ...st, fps: st.fps_xoris_kollima ?? st.fps }, m.ora)).filter(Boolean), []);
  });
}

test('αραιή ροδέλα σε γρήγορο μηχάνημα (ένα καρέ ανά 100 ή 200 ms): η παύση ανάμεσα δεν είναι αργό καρέ', t => {
  for (const keno of [100, 200]) {
    const m = mixani(t), telos = [];
    for (let i = 0; i < 40; i++) { m.kinisi(1, 17); m.stasi(keno - 17); telos.push(...m.katastasi()); }
    assert.ok(telos.every(x => x === false), `κάθε ${keno} ms`);
    t.mock.timers.reset();
  }
});

test('ροδέλα σε αργό μηχάνημα (200 ms ανά καρέ, ένα τη φορά): ο σφυγμός μετρά το πραγματικό καρέ και η προστασία ανάβει', t => {
  const m = mixani(t);
  for (let i = 0; i < 5; i++) { m.kinisi(1, 200); m.stasi(); }
  assert.deepEqual(m.katastasi(), KRYFA);
});

test('πρώτο καρέ μετά από παύση: η παύση δεν μετρά, ούτε συνεχίζει το μέτρημα της προηγούμενης κίνησης', t => {
  const m = mixani(t);
  m.kinisi(2, 200); m.stasi(20_000);           // δύο αργά καρέ και παύση
  m.kinisi(2, 200); m.stasi(20_000);
  assert.deepEqual([m.katastasi(), m.allages], [PLIRIS, []]);
});

test('καρτέλα στο παρασκήνιο στη μέση της κίνησης: το κενό δεν είναι αργό καρέ', t => {
  const eggrafo = new EventTarget(), m = mixani(t, { eggrafo });
  m.kinisi(3, 200);                            // δύο αργά διαστήματα
  eggrafo.dispatchEvent(new Event('visibilitychange'));
  m.kare({ apo: 60_000 });                     // το καρέ που περίμενε, ένα λεπτό μετά
  assert.deepEqual(m.katastasi(), PLIRIS, 'το λεπτό δεν μέτρησε ως τρίτο αργό καρέ');
  assert.ok(m.gegonota.every(st => st.max_ms <= 200), 'ούτε στον μετρητή');
  m.kinisi(1, 17); m.kinisi(60, 17);
  assert.deepEqual(m.katastasi(), PLIRIS);
});

test('φόρτωση ορόφου στη μέση της κίνησης: το κόλλημά της δεν χαρακτηρίζει αργό τον όροφο', t => {
  const m = mixani(t);
  m.kinisi(1, 17);
  for (let i = 0; i < 6; i++) { for (const f of m.ctx.anaFortosi) f({ id: String(i) }); m.kare({ apo: 900 }); }
  assert.deepEqual(m.katastasi(), PLIRIS);
});

test('ακίνητη κάμερα (φώτισμα στοιχείου) σε αργό μηχάνημα: τα κουφώματα μένουν, και μετά από αργή κίνηση', t => {
  const m = mixani(t);
  m.kinisi(1, 200); m.stasi(1000);
  m.kinisi(20, 200, { kounise: false }); m.stasi(1000);
  assert.deepEqual([m.katastasi(), m.allages], [PLIRIS, []]);
  m.kinisi(6, 200); m.stasi(5000);             // ο όροφος αποδείχτηκε αργός
  m.allages.length = 0;
  for (const ms of [200, 90]) { m.kinisi(12, ms, { kounise: false }); m.stasi(5000); }
  assert.deepEqual(m.allages, [], 'ο δείκτης πάνω στα στοιχεία δεν αναβοσβήνει τα κουφώματα');
});

test('υπόλοιπο απόσβεσης κάτω από το όριο του OrbitControls δεν είναι κίνηση', t => {
  const m = mixani(t);
  m.kinisi(1, 200); m.stasi(1000);
  for (let i = 0; i < 12; i++) { m.ctx.camera.position.x += 1e-5; m.kinisi(1, 200, { kounise: false }); }
  assert.deepEqual(m.allages, []);
});

/** Κίνηση με καρέ που κρατούν όσο λέει η λίστα (ms), και στάση. Επιστρέφει αν κρύφτηκε κάτι σε κάποιο καρέ της: [ακμές, κουφώματα]. */
function seira(m, diastimata) {
  const r = [false, false];
  for (const ms of [...diastimata, 17]) { m.kinisi(1, ms); m.katastasi().forEach((x, i) => { r[i] ||= x; }); }
  m.stasi(5000);
  return r;
}
const N = (n, ms) => Array(n).fill(ms), KATHARI = N(60, 17);

test('δύο κοντινά κολλήματα σε γρήγορο μηχάνημα: τίποτα δεν κρύβεται, ούτε μετά, και η ποιότητα δεν πέφτει', t => {
  for (const d of [[...N(60, 17), 150, ...N(4, 17), 150, ...N(120, 17)], [...N(60, 17), 700, ...N(20, 17), 700, ...N(120, 17)]]) {
    const m = mixani(t), pros = prosarmogiPoiotitas('ypsili');
    assert.deepEqual([seira(m, d), seira(m, KATHARI)], [PLIRIS, PLIRIS]);
    assert.deepEqual(m.gegonota.map(st => pros.metrisi({ ...st, fps: st.fps_xoris_kollima }, m.ora)).filter(Boolean), []);
    t.mock.timers.reset();
  }
});

test('σταθερή εναλλαγή γρήγορου και αργού καρέ: η προστασία ανάβει ολόκληρη', t => {
  for (const motivo of [[60, 120], [60, 200], [200, 200, 60], [60, 500], [17, 1000]]) {
    const m = mixani(t);
    assert.deepEqual(seira(m, Array.from({ length: 12 }, (_, i) => motivo[i % motivo.length])), KRYFA, motivo.join('/'));
    t.mock.timers.reset();
  }
});

// --- μνήμη και επιστροφή
test('παροδικό βάρος σε γρήγορο μηχάνημα: η δεύτερη κίνηση ελαφριά, η τρίτη δοκιμάζει την πλήρη εικόνα, και ξεχνιέται', t => {
  for (const ms of [80, 150]) {
    const m = mixani(t);
    assert.deepEqual(seira(m, [...N(60, 17), ...N(3, ms), ...N(120, 17)]), KRYFA);
    assert.deepEqual(seira(m, KATHARI), KRYFA);
    for (let i = 0; i < 4; i++) assert.deepEqual(seira(m, KATHARI), PLIRIS, `κίνηση ${i + 3}`);
    t.mock.timers.reset();
  }
});

test('αληθινά αργό μηχάνημα (πλήρης 200 ms, ελαφριά 17 ms): οι δοκιμές της πλήρους εικόνας αραιώνουν, δεν ξεχνιέται', t => {
  const m = mixani(t), dokimes = [];
  for (let k = 1; k <= 20; k++) {
    let vari = 0;
    for (let i = 0; i < 60; i++) { const ms = m.ctx.elafry ? 17 : 200; if (ms === 200) vari++; m.kinisi(1, ms); }   // ό,τι κρύβεται ισχύει από το επόμενο καρέ
    m.stasi(5000);
    if (vari > 2) dokimes.push(k);
    assert.ok(vari <= 4, `κίνηση ${k}: ${vari} βαριά καρέ`);
  }
  assert.deepEqual(dokimes, [1, 3, 6, 11, 20]);
});

test('αργή και η ελαφριά εικόνα: καμία δοκιμή της πλήρους', t => {
  const m = mixani(t);
  for (let k = 0; k < 6; k++) { m.kinisi(30, 100); assert.deepEqual(m.katastasi(), KRYFA); m.stasi(5000); }
  m.allages.length = 0;
  m.kinisi(2, 100);
  assert.deepEqual(m.allages, [true], 'από την αρχή');
});

test('σύντομη δοκιμή με αργό καρέ: η επόμενη μικρή κίνηση ξεκινά πάλι ελαφριά', t => {
  const m = mixani(t);
  seira(m, N(6, 200)); seira(m, KATHARI);
  assert.deepEqual(seira(m, [200]), PLIRIS, 'η δοκιμή');
  assert.deepEqual(seira(m, [17]), KRYFA);
});

test('άλλη προβολή ή τομή: άλλη εικόνα, η μνήμη της μιας δεν ισχύει για την άλλη', t => {
  const m = mixani(t);
  let provoli = 'realistiki';
  m.ctx.emfanisi.api = () => provoli;
  seira(m, N(6, 200));
  provoli = 'skiasi';
  assert.deepEqual(seira(m, KATHARI), PLIRIS);
  m.ctx.renderer.clippingPlanes = [{}];
  provoli = 'realistiki';
  assert.deepEqual(seira(m, KATHARI), PLIRIS, 'ίδια προβολή, με τομή');
  m.ctx.renderer.clippingPlanes = [];
  assert.deepEqual(seira(m, KATHARI), KRYFA, 'η αργή τη θυμάται');
});

test('δεύτερη κίνηση στον αργό όροφο: ακμές ΚΑΙ κουφώματα κρύβονται από την αρχή· σε άλλον όροφο από το μηδέν', t => {
  const m = mixani(t, { ploigisi: { kineitai: false } });
  m.kinisi(8, 200); m.stasi(5000);
  assert.deepEqual(m.katastasi(), PLIRIS);
  assert.equal(m.kinisi(2, 40), 2, 'χωρίς να περιμένει τρία αργά');
  m.stasi(5000);
  m.ctx.ploigisi.kineitai = true;              // περιστροφή με το ποντίκι: ο πυρήνας ξέρει ότι θα έρθουν κι άλλα καρέ
  assert.equal(m.kinisi(1, 40), 1);
  m.ctx.ploigisi.kineitai = false; m.stasi(5000);
  m.ctx.orofos = '2';
  assert.equal(m.kinisi(3, 200), 0, 'άλλος όροφος: δεν ξέρουμε ακόμη');
  assert.equal(m.kinisi(1, 200), 1);
});

test('ένα μόνο άλμα της κάμερας (άνοιγμα όψης) σε αργό όροφο δεν αναβοσβήνει τα κουφώματα', t => {
  const m = mixani(t);
  m.kinisi(8, 200); m.stasi(5000); m.allages.length = 0;
  m.kinisi(1, 200); m.stasi(5000);
  assert.deepEqual(m.allages, []);
});

test('η επιστροφή στην πλήρη εικόνα δεν ξανανάβει την προστασία (κανένας βρόχος)', t => {
  const m = mixani(t);
  m.kinisi(8, 200); m.stasi(5000);
  assert.deepEqual(m.allages, [true, false]);
  for (let i = 0; i < 5; i++) { m.kinisi(1, 200, { kounise: false }); m.stasi(5000); }   // το καρέ της επιστροφής
  assert.deepEqual(m.allages, [true, false]);
});

test('πατημένο ποντίκι χωρίς κίνηση: μένει ελαφρύ· αφήνοντάς το γυρίζει· κολλημένη ένδειξη δεν το κρατά για πάντα', async t => {
  const m = mixani(t, { ploigisi: { kineitai: true } });
  m.kinisi(8, 200); m.stasi(1500);
  assert.deepEqual(m.katastasi(), KRYFA, 'κρατά το κουμπί: δεν γυρίζει στο βαρύ');
  m.ctx.ploigisi.kineitai = false; m.stasi(700);
  assert.deepEqual(m.katastasi(), PLIRIS, 'το άφησε');
  m.ctx.ploigisi.kineitai = true;
  m.kinisi(4, 200); m.stasi((await neo()).PROEPILOGES_PROSTASIAS.kratimaMs + 1000);
  assert.deepEqual(m.katastasi(), PLIRIS, 'χωρίς κανένα καρέ για τόσο: η πλήρης εικόνα');
});

test('ο χρονοδιακόπτης δεν πέφτει ανάμεσα σε δύο καρέ: όσο το επόμενο έρχεται, η εικόνα μένει ελαφριά', t => {
  const m = mixani(t);
  m.kinisi(8, 200); m.allages.length = 0;
  m.kare({ apo: 2500 }); m.kare({ apo: 2500 });   // καρέ πολύ πιο αργά από τα προηγούμενα
  assert.deepEqual(m.allages, []);
});

test('prosarmogi(false): τίποτα δεν κρύβεται, όσο αργό κι αν είναι', t => {
  const m = mixani(t);
  m.a.api.prosarmogi(false);
  assert.equal(m.kinisi(12, 200), 0);
  assert.deepEqual(m.katastasi(), PLIRIS);
});

test('στιγμιότυπο (θέμα BCF, εξαγωγή) αμέσως μετά από κίνηση: ποτέ με κρυμμένα κουφώματα', t => {
  const m = mixani(t);
  m.kinisi(8, 200);
  m.a.plirisEikona();
  assert.deepEqual(m.katastasi(), PLIRIS);
  assert.ok(/ctx\.stigmiotypo = [^;]*plirisEikona/.test(readFileSync(join(V3, 'pyrinas.js'), 'utf8')), 'ο πυρήνας το καλεί πριν από κάθε στιγμιότυπο');
});

// --- μετρητής
test('ο μετρητής μετρά και τα πολύ αργά καρέ', t => {
  for (const [ms, fps] of [[121, 8.3], [200, 5], [500, 2]]) {
    const m = mixani(t);
    m.a.api.prosarmogi(false);
    m.kinisi(20, ms);
    assert.ok(m.gegonota.length > 0, `${ms} ms: βγήκε μέτρηση`);
    assert.ok(m.gegonota.every(st => st.fps === fps && st.fps_xoris_kollima === fps), JSON.stringify(m.gegonota.map(st => st.fps)));
    t.mock.timers.reset();
  }
});

test('παράμετροι: αλλάζουν ανά σελίδα, με παγωμένες προεπιλογές', async t => {
  const { PROEPILOGES_PROSTASIAS: P } = await neo();
  assert.ok(Object.isFrozen(P));
  assert.deepEqual({ ...P }, { argoKareMs: 66, argaKare: 3, argaSeKare: 6, meridioKollimaton: 0.25, deigmaMs: 1000, epsKinisis: 1e-6, dokimiMeta: 1, kareDokimis: 20,
    anamoniKare: 2, kratimaMs: 3000, analysiKinisi: 1, klimakaDokimis: 0.5, orioPixel: 0.5 });
  const m = mixani(t, { parametroi: { argoKareMs: 300, argaKare: 5 } });
  assert.equal(m.kinisi(12, 250), 0, 'όριο 300 ms');
  m.stasi(5000);
  assert.equal(m.kinisi(12, 350), 6, 'πέντε αργά');
});

test('ανάλυση: 1 στην ελαφριά λειτουργία, ποτέ πιο πολλά pixel από την κανονική· μισή στη δοκιμή', async () => {
  const { analysiKare } = await neo();
  assert.equal(analysiKare({ elafry: false, pixelRatio: 1.5 }), 1.5);
  assert.equal(analysiKare({ elafry: true, pixelRatio: 1.5 }), 1);
  assert.equal(analysiKare({ elafry: true, pixelRatio: 0.8 }), 0.8, 'σμίκρυνση στον browser');
  assert.equal(analysiKare({ elafry: true, pixelRatio: 1, analysiKinisi: 0.6 }), 0.6);
  assert.equal(analysiKare({ elafry: false, pixelRatio: 1.5, klimaka: 0.5 }), 0.75);
});

test('δοκιμή σε μισή ανάλυση: λέει αν φταίνε τα pixel ή τα τρίγωνα· σε γρήγορο μηχάνημα δεν βγάζει συμπέρασμα', async () => {
  const { aitiaArgis } = await neo();
  const st = ms => ({ mesos_ms: ms, fps: 1000 / ms });
  assert.deepEqual(aitiaArgis(st(200), st(60), 0.5), { aitia: 'pixel', meridio_pixel: 0.93 });
  assert.deepEqual(aitiaArgis(st(200), st(190), 0.5), { aitia: 'trigwna', meridio_pixel: 0.07 });
  assert.deepEqual(aitiaArgis(st(200), st(210), 0.5), { aitia: 'trigwna', meridio_pixel: 0 });
  assert.deepEqual(aitiaArgis(st(16.7), st(16.7), 0.5), { aitia: 'kamia', meridio_pixel: null }, 'το μηχάνημα προλαβαίνει την οθόνη');
});

test('metrisi({ misiAnalysi }): δεύτερη περιστροφή σε μισή ανάλυση, και η ανάλυση γυρίζει στην κανονική και μετά από σφάλμα', async () => {
  const klimakes = [], ctx = { orofos: '1', leitourgia: 'all', info: { calls: 7, triangles: 9 }, emfanisi: { efarmogi() {}, api: () => 'skiasi' }, ev: { emit() {} }, zitaSxediasi() {},
    megethos() { klimakes.push(ctx.klimakaAnalysis ?? 1); }, oratotitaEpipedon() {}, proSxediasi: [], oratoi: () => ['1'], enimerosi: async () => {},
    controls: { target: new THREE.Vector3() }, camera: new THREE.PerspectiveCamera(), canvas: {},
    renderer: { getContext: () => ({ getExtension: () => null, getParameter: () => 'gpu' }), getPixelRatio: () => 1 },
    ploigisi: { katastasi: () => ({}), estiasi() {}, orise() {}, kontaMakria() {} } };
  ctx.camera.position.set(0, 0, 10);
  const a = apodosi(ctx); let t = 1000;
  const id = setInterval(() => { if (!ctx.proSxediasi.length) return; const ms = (ctx.klimakaAnalysis ?? 1) < 1 ? 40 : 150; for (const f of [...ctx.proSxediasi]) f(t += ms); a.katagrafi(t, 1); }, 2);
  try {
    const r = await a.api.metrisi({ leitourgies: ['all'], diarkeia: 600, misiAnalysi: true }), [x] = r.apotelesmata;
    assert.deepEqual([x.mesos_ms, x.calls, x.trigwna], [150, 7, 9]);
    assert.deepEqual([x.misi_analysi.klimaka, x.misi_analysi.mesos_ms, x.aitia], [0.5, 40, 'pixel']);
    assert.deepEqual(klimakes, [0.5, 1]);
    const xoris = await a.api.metrisi({ leitourgies: ['all'], diarkeia: 300 });
    assert.ok(!('misi_analysi' in xoris.apotelesmata[0]), 'μόνο όταν ζητηθεί');
  } finally { clearInterval(id); }
  ctx.klimakaAnalysis = 0.5; ctx.enimerosi = async () => { ctx.enimerosi = async () => {}; throw new Error('δοκιμή'); };
  await assert.rejects(a.api.metrisi({ leitourgies: ['one'], misiAnalysi: true }), /δοκιμή/);
  assert.equal(ctx.klimakaAnalysis, 1);
  a.katastrofi();
});
