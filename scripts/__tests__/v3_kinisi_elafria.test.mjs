// 3D-ΕΛΑΦ-08 (ADR-0036): η ανάλυση της κίνησης ακολουθεί τον μετρημένο χρόνο των καρέ, η πλήρης εικόνα δεν αρχίζει πάνω σε νέο
// πάτημα, και οι επιχώσεις και στρώσεις δεν σχεδιάζονται στην κίνηση. Ψεύτικο ρολόι: ίδιο αποτέλεσμα σε κάθε υπολογιστή.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { apodosi } = await import('../../public/v3/apodosi.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const { KatastasiStoixeion } = await import('../../public/v3/ylika.js');
const { analysiKare } = await import('../../public/v3/prostasia_kinisis.js');
const K = await import('../../public/v3/kinisi_elafria.js');

/** Ο βρόχος του πυρήνα· ms(κλίμακα, πλήρης) = πόσα ms κρατά ένα καρέ. */
function mixani(t, ms, { parametroi } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const allages = [], plires = [], ploigisi = { kineitai: false, xeirismos: false, patimeno: false, ypoloipoZoum: 0 };
  let ora = 1000, zitithike = false, seKare = false, sfygmos = false;
  const ctx = {
    ev: new Gegonota(), parametroi, ploigisi, orofos: '1', leitourgia: 'all', elafry: false, xorisAkmes: false, info: { calls: 1, triangles: 3 },
    camera: new THREE.PerspectiveCamera(), canvas: {}, anaFortosi: [], renderer: { getContext: () => ({}), getPixelRatio: () => 1 },
    emfanisi: { efarmogi() {} }, oratotitaEpipedon() {}, zitaSxediasi() { zitithike = true; }, perimeneiKare: () => zitithike || seKare,
    megethos() { allages.push([ctx.elafry, ctx.klimakaKinisis ?? 1]); },
  };
  const a = apodosi(ctx);
  const perna = x => { for (let m = x; m > 0; m -= 10) { t.mock.timers.tick(Math.min(10, m)); ora += Math.min(10, m); } };
  function kare() {
    zitithike = false; sfygmos = false;
    a.prinTiSxediasi();
    const pliris = !ctx.elafry, dt = ms(ctx.elafry ? ctx.klimakaKinisis ?? 1 : 1, pliris);
    if (pliris) plires.push(ora);
    a.katagrafi(ora, 1);
    seKare = true; perna(dt); seKare = false; sfygmos = true;
  }
  t.after(() => a.katastrofi());
  return {
    ctx, a, ploigisi, plires, allages, perna, kare,
    get klimaka() { return ctx.klimakaKinisis ?? 1; },
    get ora() { return ora; },
    /** Σύρσιμο με n καρέ και άφημα του κουμπιού. */
    syrsimo(n) { ploigisi.patimeno = ploigisi.kineitai = true; for (let i = 0; i < n; i++) { ctx.camera.position.x += 0.5; kare(); } ploigisi.patimeno = ploigisi.kineitai = false; },
    /** Κανένα γεγονός για `x` ms· καρέ μόνο αν ζητηθεί. */
    stasi(x) { for (const telos = ora + x; ora < telos;) { if (zitithike) kare(); else { if (sfygmos) { sfygmos = false; a.sfygmos(ora); } perna(10); } } },
  };
}

test('αργό μηχάνημα που το βαραίνουν τα pixel: 1 → 0,66 → 0,5, και στη στάση η πλήρης εικόνα', t => {
  const m = mixani(t, k => 1000 * k * k);
  m.syrsimo(20);
  assert.equal(m.klimaka, 0.5);
  assert.deepEqual(m.allages.filter(([e]) => e).map(([, k]) => k), [1, 0.66, 0.5], 'ένα σκαλί τη φορά, καθένα μία φορά');
  m.stasi(4000);
  assert.equal(m.ctx.elafry, false);
  m.syrsimo(2);
  assert.equal(m.klimaka, 0.5, 'η επόμενη κίνηση συνεχίζει από το ίδιο σκαλί');
});

test('αργό μηχάνημα που το βαραίνουν τα τρίγωνα: το κατέβασμα δεν ωφελεί, άρα γυρίζει στο 1 και μένει', t => {
  const m = mixani(t, () => 500);
  m.syrsimo(40);
  assert.equal(m.klimaka, 1);
  assert.deepEqual(m.allages.filter(([e]) => e).map(([, k]) => k), [1, 0.66, 1]);
});

test('γρήγορο μηχάνημα: καμία αλλαγή ανάλυσης, ούτε με ελαφριά εικόνα ούτε με μεμονωμένα κολλήματα', t => {
  let i = 0;
  const m = mixani(t, () => (++i % 25 ? 17 : 700));
  m.ctx.poiotita3d = { katigoria: 'elafria', kinisi() {} };
  m.syrsimo(300);
  assert.ok(m.ctx.elafry);
  assert.deepEqual([m.klimaka, m.ctx.klimakaKinisis], [1, undefined]);
});

test('διαστήματα εναλλάξ σύντομα και μεγάλα (μηχάνημα που εναλλάσσει γρήγορο και αργό καρέ): ίδια απόφαση με τον μέσο όρο τους', () => {
  const trexe = (n, kostos) => { const a = K.analysiKinisis(), eide = [1]; for (let i = 0; i < n; i++) { a.kare(i % 2 ? 2 * kostos(a.klimaka) - 16 : 16, a.klimaka); if (a.klimaka !== eide.at(-1)) eide.push(a.klimaka); } return eide; };
  assert.deepEqual(trexe(60, k => 500 * k * k), [1, 0.66, 0.5], 'pixel');
  assert.deepEqual(trexe(60, () => 500), [1, 0.66, 1], 'τρίγωνα');
});

test('υστέρηση: ανεβαίνει μόνο όταν χωρά και το επάνω σκαλί', () => {
  const a = K.analysiKinisis(), n = (x, ms) => { for (let i = 0; i < x; i++) a.kare(ms, a.klimaka); };
  n(4, 200); assert.equal(a.klimaka, 0.66);
  n(4, 90); assert.equal(a.klimaka, 0.5);
  n(60, 50); assert.equal(a.klimaka, 0.5, '50 ms εδώ θα γίνονταν 87 στο 0,66');
  n(20, 20); assert.equal(a.klimaka, 0.66);
  n(60, 40); assert.equal(a.klimaka, 0.66, 'ούτε πάνω ούτε κάτω');
  n(20, 17); assert.equal(a.klimaka, 1);
  for (let i = 0; i < 6; i++) a.kare(900, 0.5); assert.equal(a.klimaka, 1, 'καρέ άλλης κλίμακας δεν μετρούν');
});

test('κατέβασμα που δεν ωφέλησε ξαναδοκιμάζεται μετά από μερικές κινήσεις ή σε άλλη εικόνα', () => {
  const a = K.analysiKinisis(), n = (x, ms) => { for (let i = 0; i < x; i++) a.kare(ms, a.klimaka); };
  n(8, 500); assert.equal(a.klimaka, 1); n(10, 500); assert.equal(a.klimaka, 1);
  for (let i = 0; i < K.PROEPILOGES_KINISIS_ELAFRIAS.dokimiAnalysisMeta; i++) a.telos();
  n(4, 500); assert.equal(a.klimaka, 0.66); n(4, 500); assert.equal(a.klimaka, 1);
  a.xana(); n(4, 500); assert.equal(a.klimaka, 0.66);
});

test('η ανάλυση της κίνησης δεν αγγίζει την πλήρη εικόνα', () => {
  assert.equal(analysiKare({ elafry: true, pixelRatio: 1.5, klimakaKinisis: 0.5 }), 0.5);
  assert.equal(analysiKare({ elafry: true, pixelRatio: 0.8, klimakaKinisis: 0.5 }), 0.4);
  assert.equal(analysiKare({ elafry: false, pixelRatio: 1.5, klimakaKinisis: 0.5 }), 1.5);
});

test('ακριβή πλήρης εικόνα: στην επόμενη στάση περιμένει όσο κράτησε η προηγούμενη', t => {
  const m = mixani(t, (k, pliris) => (pliris ? 1200 : 100));
  m.ctx.poiotita3d = { katigoria: 'elafria', kinisi() {} };
  const anamoni = () => { m.syrsimo(6); const t0 = m.ora, n = m.plires.length; m.stasi(5000); assert.equal(m.plires.length, n + 1); return m.plires.at(-1) - t0; };
  const prwti = anamoni(), deyteri = anamoni();
  assert.ok(prwti <= 400, `πρώτη ${prwti}`);
  assert.ok(deyteri >= 1100 && deyteri <= 1500, `δεύτερη ${deyteri}`);
  assert.equal(K.anamoniPlirous(9000, 300), 1500); assert.equal(K.anamoniPlirous(17, 300), 300);
});

test('πάτημα πριν αρχίσει η πλήρης εικόνα, χωρίς ακόμη κίνηση: δεν αρχίζει, και το σύρσιμο βγαίνει ελαφρύ', t => {
  const m = mixani(t, (k, pliris) => (pliris ? 1200 : 100));
  m.ctx.poiotita3d = { katigoria: 'elafria', kinisi() {} };
  m.syrsimo(6);
  while (!m.ctx.perimeneiKare()) { m.a.sfygmos(m.ora); m.perna(10); }   // η πλήρης ζητήθηκε, το καρέ της δεν ήρθε ακόμη
  assert.equal(m.ctx.elafry, false);
  m.ploigisi.patimeno = true;
  m.kare(); m.stasi(1000);
  m.syrsimo(4);
  assert.equal(m.plires.length, 0, 'κανένα βαρύ καρέ');
  m.stasi(5000);
  assert.equal(m.plires.length, 1, 'μετά η πλήρης, μία φορά');
});

test('κουμπί που φαίνεται πατημένο για πάντα: η πλήρης εικόνα γυρίζει, μία φορά', t => {
  const m = mixani(t, () => 100);
  m.ctx.poiotita3d = { katigoria: 'elafria', kinisi() {} };
  m.syrsimo(6); m.ploigisi.patimeno = true;
  m.stasi(15_000);
  assert.deepEqual([m.plires.length, m.ctx.elafry], [1, false]);
});

test('πάτημα που περιμένει στον browser', () => {
  assert.equal(K.perimeneiPatima({ scheduling: { isInputPending: () => true } }), true);
  assert.equal(K.perimeneiPatima({ scheduling: { isInputPending: () => false } }), false);
  assert.equal(K.perimeneiPatima({}), false, 'browser χωρίς το API');
});

test('επίπεδα της ελαφριάς εικόνας: ονόματα και προθέματα· άλλη σελίδα δίνει τη δική της λίστα', () => {
  const e = K.einaiElafry();
  assert.deepEqual(['ΚΟΥΦΩΜΑΤΑ', 'ΚΑΓΚΕΛΑ', 'ΕΠΙΧΩΣΗ_ΠΕΡΙΜΕΤΡΙΚΑ', 'ΣΤΡΩΣΗ_ΣΚΥΡΑ_Α', 'ΤΟΙΧΟΠΟΙΙΕΣ', 'ΕΚΣΚΑΦΗ_ΠΡΑΝΗ', undefined].map(e), [true, true, true, true, false, false, false]);
  assert.deepEqual(['Α', 'ΚΟΥΦΩΜΑΤΑ'].map(K.einaiElafry(['Α'])), [true, false]);
});

test('στην κίνηση κρύβονται τα ελαφριά επίπεδα, αλλά αν φαίνονται μόνο αυτά η οθόνη δεν αδειάζει', () => {
  const feats = [{ ly: 'ΤΟΙΧΟΠΟΙΙΕΣ', bb: [0, 0, 0, 1, 1, 1] }, { ly: 'ΚΟΥΦΩΜΑΤΑ', bb: [0, 0, 0, 1, 1, 1] }];
  const pl = (i, elafry) => ({ visible: true, userData: { ids: [i], elafry } });
  const r = { id: '1', feats, kat: new KatastasiStoixeion(2), group: { visible: true }, meshes: [pl(0, false), pl(1, true)] };
  const ctx = { ev: new Gegonota(), idx: {}, FL: new Map([['1', r]]), oratoi: () => ['1'], elafry: true, anaFortosi: [], emfanisi: { efarmogi() {} }, zitaSxediasi() {} };
  const o = oratotita(ctx), faint = () => r.meshes.map(x => x.visible);
  o.efarmogi(); assert.deepEqual(faint(), [true, false]);
  r.meshes[0].userData.keno = true;
  o.efarmogi(); assert.deepEqual(faint(), [false, true]);
  ctx.elafry = false; r.meshes[0].userData.keno = false;
  o.efarmogi(); assert.deepEqual(faint(), [true, true]);
});
