// ΣΥΓ-05 (#364): κάναβος και ετικέτες· καθαρή λογική σε συνθετικά δεδομένα με το σχήμα του pagonis-bim (dedomena_3d_index.schema.json),
// και οι γραμμές των αξόνων στη σκηνή με το αληθινό three.js (χωρίς browser).
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const { kanavosApoUrl, urlMeKanavo, ypografiEpipedon, ypopsifies, epilexeEtiketes, xromataEtiketas, thesisGrammon, kanavos, ELAXISTI_ANTITHESI } = await import('../../public/v3/kanavos.js');
const THREE = await import('three');
const { antithesi } = await import('../../public/v3/karfitses.js');

// Όπως τα γράφει το exagogi.py του pagonis-bim: ένας IfcGrid ανά εγγραφή, οι άξονες U / V / W μέσα του, σημεία ΗΔΗ σε συντεταγμένες σελίδας.
const axonas = (etiketa, arxi, telos, omada = 'U') => ({ etiketa, omada, kampyli: arxi ? 'IfcPolyline' : 'IfcCircle', arxi, telos });
const GID = '0123456789abcdefghijkl';
const INDEX = {
  kanavos: [
    { global_id: GID, onoma: 'Κάναβος', orofos: null, axones: [
      axonas('A', [0, 0, 0], [10, 0, 0]),
      axonas('B', null, null),                         // καμπύλη που δεν είναι ευθεία (π.χ. IfcCircle)
      axonas('C', [0, 0, 0], null, 'V'),
      axonas(null, [0, 0, 2], [10, 0, 2], 'V'),         // χωρίς AxisTag: γραμμή χωρίς ετικέτα
    ] },
    { global_id: GID.replace('0', 'Z'), onoma: null, orofos: '2', axones: [axonas('D', [0, 6, 0], [10, 6, 0])] },
  ],
  orofoi: [
    { id: '1', onoma: 'Ισόγειο', perigrafi: 'Καταστήματα', stathmi_m: 0, bbox: [0, 0, 0, 10, 3, 6] },
    { id: '2', onoma: 'Α΄ όροφος', perigrafi: null, stathmi_m: 3, bbox: [0, 3, 0, 10, 6, 6] },
  ],
  xoroi: [{ guid: 'g1', onoma: 'Σαλόνι', thesi: [2, 1, 3], orofos: '1' }],
};

test('άξονας με arxi ή telos = null δεν σχεδιάζεται· άξονας χωρίς etiketa: γραμμή χωρίς ετικέτα', () => {
  const k = ypopsifies(INDEX).filter(u => u.eidos === 'kanavos');
  assert.deepEqual(k.map(u => u.onoma), ['A', '', 'D']);
  assert.deepEqual(k[1].theseis, [], 'καμία θέση ετικέτας για άξονα χωρίς etiketa');
  assert.equal(thesisGrammon(k).length, 3 * 6, 'τρεις γραμμές');
});

test('κάναβος σε όροφο που δεν φαίνεται κρύβεται· όροφος που δεν φαίνεται κρύβει και τους χώρους του· κάναβος χωρίς όροφο μένει', () => {
  const ora = new Set(['1']);
  const u = ypopsifies(INDEX, { orato: id => ora.has(id) });
  assert.deepEqual(u.map(x => x.onoma), ['A', '', 'Ισόγειο', 'Σαλόνι']);
  assert.equal(u.find(x => x.eidos === 'orofos').keimeno, 'Ισόγειο · Καταστήματα');
});

test('χωρίς δεδομένα ή με σκουπίδια: καμία υποψήφια, κανένα σφάλμα', () => {
  for (const x of [null, undefined, 5, {}, { kanavos: 'x', orofoi: 3 }, { orofoi: [{ id: '1', bbox: [1, 2] }] },
    { kanavos: [null, { axones: 'x' }, { axones: [null, axonas('Ε', [0, 0], [1, 1, 1]), axonas('Ζ', [0, 0, NaN], [1, 1, 1])] }] }]) assert.deepEqual(ypopsifies(x), [], JSON.stringify(x));
});

test('τα σημεία του index είναι ΗΔΗ συντεταγμένες της σελίδας (x = x_ifc, y = z_ifc, z = −y_ifc): χωρίς δεύτερη μετατροπή', () => {
  const [a] = ypopsifies({ kanavos: [{ global_id: GID, onoma: null, orofos: null, axones: [axonas('A', [1, 2, 3], [4, 5, 6])] }] });
  assert.deepEqual(a.grammi, [[1, 2, 3], [4, 5, 6]]);
  assert.deepEqual(a.theseis, [[1, 2, 3], [4, 5, 6]]);
});

test('όροφος του ΣΥΓ-Δ χωρίς bbox (όπως στο σχήμα): bbox και όνομα από το ευρετήριο των GLB', () => {
  const ix = { orofoi: [{ id: '1', onoma: 'Ισόγειο', perigrafi: null, stathmi_m: 0 }, { id: '2', onoma: null, perigrafi: null, stathmi_m: 3 }, { id: 'xo', onoma: null }] };
  const glb = { 1: { onoma: 'ΙΣΟΓΕΙΟ', bbox: [0, 0, 0, 10, 3, 6] }, 2: { onoma: 'Α ΟΡΟΦΟΣ', bbox: [0, 3, 0, 10, 6, 6] } };
  const u = ypopsifies(ix, { orofosGlb: id => glb[id] });
  assert.deepEqual(u.map(x => x.keimeno), ['Ισόγειο', 'Α ΟΡΟΦΟΣ'], 'το όνομα του ΣΥΓ-Δ προηγείται· ο όροφος χωρίς bbox πουθενά δεν σχεδιάζεται');
  assert.deepEqual(u[1].theseis, [[0, 3, 3]]);
  assert.deepEqual(ypopsifies(ix), [], 'χωρίς ευρετήριο GLB: τίποτα');
});

const proboli = (x, y, mprosta = true) => () => ({ x, y, mprosta });
const ola = { W: 400, H: 300, metro: () => 40, ypsos: 14 };   // πλάτος 52, ύψος 20

test('πρώτα ο κάναβος, μετά όροφοι, μετά χώροι· η ετικέτα με τη χαμηλότερη προτεραιότητα χάνει στην επικάλυψη', () => {
  const u = [
    { eidos: 'xoros', keimeno: 'X', theseis: [[0, 0, 0]] },
    { eidos: 'orofos', keimeno: 'O', theseis: [[0, 0, 0]] },
    { eidos: 'kanavos', keimeno: 'K', theseis: [[0, 0, 0]] },
  ];
  const e = epilexeEtiketes(u, { ...ola, proboli: proboli(200, 150) });
  assert.deepEqual(e.map(x => x.keimeno), ['K']);
});

test('καμία επικάλυψη: ό,τι επιλέγεται δεν τέμνεται, ό,τι απορρίπτεται τέμνει κάποιο επιλεγμένο', () => {
  const u = Array.from({ length: 30 }, (_, i) => ({ eidos: 'xoros', keimeno: `x${i}`, theseis: [[i * 7, (i * 13) % 50, 0]] }));
  const pr = ([x, y]) => ({ x: 60 + x, y: 40 + y, mprosta: true });
  const e = epilexeEtiketes(u, { ...ola, proboli: pr });
  assert.ok(e.length > 0 && e.length < u.length);
  const tomi = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
  for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) assert.ok(!tomi(e[i], e[j]), `${e[i].keimeno} ~ ${e[j].keimeno}`);
  const kept = new Set(e.map(x => x.keimeno));
  for (const x of u.filter(x => !kept.has(x.keimeno))) {
    const p = pr(x.theseis[0]), s = { x: p.x, y: p.y, w: 52, h: 20 };
    assert.ok(e.some(k => tomi(s, k)) , `${x.keimeno} απορρίφθηκε χωρίς λόγο`);
  }
});

test('πίσω από την κάμερα, έξω από τον καμβά ή κομμένο από τομή: κρυφό', () => {
  const u = [{ eidos: 'kanavos', keimeno: 'A', theseis: [[0, 0, 0]] }];
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: proboli(200, 150, false) }).length, 0, 'πίσω από την κάμερα');
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: proboli(-5, 150) }).length, 0, 'έξω αριστερά');
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: proboli(200, 295) }).length, 0, 'κομμένη από τον καμβά κάτω');
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: () => null }).length, 0, 'χωρίς προβολή');
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: proboli(200, 150), krymmeno: () => true }).length, 0, 'κομμένη από τομή');
  assert.equal(epilexeEtiketes(u, { ...ola, proboli: proboli(200, 150) }).length, 1);
});

test('άξονας: ετικέτα και στα δύο άκρα· ετικέτα χωρίς κείμενο ποτέ', () => {
  assert.equal(epilexeEtiketes([{ eidos: 'kanavos', keimeno: '', theseis: [[0, 0, 0]] }], { ...ola, proboli: proboli(200, 150) }).length, 0);
  const [a] = ypopsifies({ kanavos: [{ global_id: GID, onoma: null, orofos: null, axones: [axonas('A', [0, 0, 0], [50, 0, 0])] }] });
  const e = epilexeEtiketes([a], { ...ola, proboli: ([x]) => ({ x: 60 + x * 6, y: 100, mprosta: true }) });
  assert.equal(e.length, 2);
});

test('αντίθεση ≥ 4,5:1 σε φωτεινό και σκοτεινό θέμα, και όταν το θέμα δίνει κακά χρώματα', () => {
  for (const x of [{ fonto: '#ffffff', melani: '#1a1a1a' }, { fonto: '#101418', melani: '#e8eaed' }, { fonto: '#777777', melani: '#808080' }, { fonto: 'κακό', melani: null }, undefined]) {
    const c = xromataEtiketas(x);
    assert.ok(antithesi(c.melani, c.fonto) >= ELAXISTI_ANTITHESI, JSON.stringify(x));
  }
  assert.deepEqual(xromataEtiketas({ fonto: '#ffffff', melani: '#1a1a1a' }), { fonto: '#ffffff', melani: '#1a1a1a' }, 'καλά χρώματα μένουν ως έχουν');
});

test('η υπογραφή τομής αλλάζει όταν αλλάζει ή μετακινείται το επίπεδο (αλλιώς οι ετικέτες δεν ξαναϋπολογίζονται με σταθερή κάμερα)', () => {
  const p = (nx, ny, nz, c) => ({ normal: { x: nx, y: ny, z: nz }, constant: c });
  assert.equal(ypografiEpipedon(), '');
  assert.equal(ypografiEpipedon([]), '');
  assert.notEqual(ypografiEpipedon([p(0, 1, 0, 2)]), ypografiEpipedon([p(0, 1, 0, 3)]), 'μετακίνηση');
  assert.notEqual(ypografiEpipedon([p(0, 1, 0, 2)]), ypografiEpipedon([p(1, 0, 0, 2)]), 'αλλαγή κατεύθυνσης');
  assert.notEqual(ypografiEpipedon([p(0, 1, 0, 2)]), ypografiEpipedon([]), 'αφαίρεση');
  assert.equal(ypografiEpipedon([p(0, 1, 0, 2)]), ypografiEpipedon([p(0, 1, 0, 2)]), 'ίδιο = ίδια υπογραφή');
});

test('η υπογραφή κατάστασης του κάναβου περιλαμβάνει τα επίπεδα τομής (σύνδεση)', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../../public/v3/kanavos.js', import.meta.url), 'utf8');
  assert.match(src, /ypografiEpipedon\(ctx\.renderer\??\.clippingPlanes\)/, 'η ypografiEpipedon πρέπει να μπαίνει στην υπογραφή του cache');
});

/** Ψεύτικος πυρήνας: αληθινή σκηνή three.js, χωρίς DOM (οι ετικέτες HTML δεν φτιάχνονται, οι γραμμές ναι). */
function pyrinas(ora = ['1', '2']) {
  const ctx = { THREE, canvas: { ownerDocument: null, parentElement: null }, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(),
    metaSxediasi: [], proSxediasi: [], oratoi: () => ora, zitaSxediasi() { ctx.zitimata++; }, zitimata: 0,
    idx: { orofoi: [] }, flo: () => null };
  const k = kanavos(ctx);
  const kare = () => ctx.proSxediasi.forEach(f => f());
  const grammi = () => ctx.scene.getObjectByName('v3-kanavos');
  return { ctx, k, kare, grammi };
}

test('γραμμές αξόνων: ένα LineSegments στη σκηνή, μόνο με δεδομένα και ανοιχτό· κλείσιμο, όροφος, καταστροφή', () => {
  const { ctx, k, kare, grammi } = pyrinas(['1']);
  kare();
  assert.equal(grammi().visible, false, 'χωρίς index: τίποτα');
  k.api.vale(INDEX); kare();
  assert.equal(grammi().visible, true);
  assert.equal(grammi().geometry.getAttribute('position').count, 2 * 2, 'A + ο άξονας χωρίς ετικέτα· ο D είναι στον κρυφό όροφο 2');
  assert.ok(grammi().geometry.getAttribute('lineDistance'), 'διακεκομμένη: computeLineDistances');
  assert.equal(k.api.grammes(), 2);
  k.api.anoixto(false); kare();
  assert.equal(grammi().visible, false, 'κλειστό');
  k.api.anoixto(true); kare();
  assert.equal(grammi().visible, true);
  k.thema({ fonto: '#101418', melani: '#e8eaed' }); kare();
  assert.equal(grammi().material.color.getHexString(), 'e8eaed', 'χρώμα από το θέμα');
  k.katastrofi();
  assert.equal(grammi(), undefined);
  assert.equal(ctx.proSxediasi.length + ctx.metaSxediasi.length, 0);
});

test('γραμμές: καμία δουλειά ανά καρέ όταν δεν αλλάζει τίποτα (η γεωμετρία μένει η ίδια)', () => {
  const { k, kare, grammi } = pyrinas();
  k.api.vale(INDEX); kare();
  const g = grammi().geometry;
  for (let i = 0; i < 5; i++) kare();
  assert.equal(grammi().geometry, g);
  k.api.vale(null); kare();
  assert.equal(grammi().visible, false, 'καθαρισμός');
});

test('URL: «?kanavos=0» = κλειστό, αλλιώς ανοιχτό· το URL γράφει μόνο το κλειστό και κρατά τις άλλες παραμέτρους', () => {
  assert.equal(kanavosApoUrl('?kanavos=0'), false);
  assert.equal(kanavosApoUrl('?emfanisi=xray&kanavos=0'), false);
  for (const s of ['', '?kanavos=1', '?kanavos=', '?emfanisi=xray', undefined, null]) assert.equal(kanavosApoUrl(s), true, String(s));
  assert.equal(urlMeKanavo('https://x.el/?emfanisi=xray#3d', false), 'https://x.el/?emfanisi=xray&kanavos=0#3d');
  assert.equal(urlMeKanavo('https://x.el/?kanavos=0&emfanisi=xray', true), 'https://x.el/?emfanisi=xray');
});

/** Ψεύτικο έγγραφο με μόνο το window (location / history), και το κουμπί που δίνει η σελίδα· χωρίς δοχείο, άρα χωρίς ετικέτες HTML. */
function meKoumpi(search = '') {
  const koumpi = Object.assign(new EventTarget(), { hidden: true, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } });
  const loc = { href: 'https://x.el/' + search, search };
  const history = { state: null, replaceState(_s, _t, u) { loc.href = String(u); loc.search = new URL(loc.href).search; } };
  const egg = { defaultView: { location: loc, history } };
  const t = pyrinas(['1']);
  t.k.katastrofi();   // ο πυρήνας χωρίς έγγραφο· ξανά με το έγγραφο
  const ctx = { ...t.ctx, canvas: { ownerDocument: egg, parentElement: null }, scene: new THREE.Scene(), proSxediasi: [], metaSxediasi: [] };
  const k = kanavos(ctx);
  assert.equal(k.api.koumpi(koumpi), koumpi);
  return { k, koumpi, loc, ctx, kare: () => ctx.proSxediasi.forEach(f => f()) };
}

test('κουμπί «Κάναβος»: κρυφό χωρίς δεδομένα, aria-pressed, κλικ = ίδια εντολή με το G, URL ενημερώνεται · katastrofi', () => {
  const { k, koumpi, loc, kare } = meKoumpi('?emfanisi=xray');
  assert.equal(koumpi.hidden, true, 'χωρίς index: κρυφό');
  k.api.vale(INDEX); kare();
  assert.equal(koumpi.hidden, false);
  assert.equal(koumpi.attrs['aria-pressed'], 'true');
  assert.equal(k.api.grammes(), 2);
  koumpi.dispatchEvent(new Event('click')); kare();
  assert.equal(k.api.anoixto(), false);
  assert.equal(koumpi.attrs['aria-pressed'], 'false');
  assert.equal(k.api.grammes(), 0, 'κλειστό: καμία γραμμή');
  assert.equal(loc.search, '?emfanisi=xray&kanavos=0');
  assert.equal(k.api.enallagi(), true, 'G (pliktra.js): η ίδια εντολή');
  assert.equal(koumpi.attrs['aria-pressed'], 'true');
  assert.equal(loc.search, '?emfanisi=xray');
  k.api.vale(null);
  assert.equal(koumpi.hidden, true, 'καθαρισμός: ξανά κρυφό');
  k.api.koumpi(null);
  koumpi.dispatchEvent(new Event('click'));
  assert.equal(k.api.anoixto(), true, 'αποσυνδεδεμένο κουμπί: τίποτα');
  k.api.koumpi(koumpi);
  k.katastrofi();
  koumpi.dispatchEvent(new Event('click'));
  assert.equal(k.api.anoixto(), true, 'μετά την καταστροφή το κλικ δεν κάνει τίποτα');
});

test('«?kanavos=0» στο URL: ξεκινά κλειστό (κουμπί όχι πατημένο, καμία γραμμή)', () => {
  const { k, koumpi, kare } = meKoumpi('?kanavos=0');
  k.api.vale(INDEX); kare();
  assert.equal(k.api.anoixto(), false);
  assert.equal(koumpi.attrs['aria-pressed'], 'false');
  assert.equal(k.api.grammes(), 0);
});

test('ΠΑΡ-01: η μέτρηση της ετικέτας έρχεται από το METRO_ETIKETAS και αλλάζει από τις επιλογές', async () => {
  const { METRO_ETIKETAS } = await import('../../public/v3/kanavos.js');
  assert.ok(Object.isFrozen(METRO_ETIKETAS));
  const u = [{ eidos: 'kanavos', keimeno: 'ΑΒΓ', theseis: [[0, 0, 0]] }];
  const vasi = { W: 400, H: 300, proboli: proboli(200, 150) };
  const [pro] = epilexeEtiketes(u, vasi);
  assert.equal(pro.w, 3 * METRO_ETIKETAS.pxAnaXaraktira + 12, 'προεπιλογή: πλάτος ανά χαρακτήρα + 6 px κάθε πλευρά');
  assert.equal(pro.h, METRO_ETIKETAS.ypsos + 6, 'προεπιλογή: ύψος + 3 px πάνω και κάτω');
  assert.deepEqual([pro.w, pro.h], [33, 24], 'οι σημερινές προεπιλογές μένουν ίδιες');
  const [alli] = epilexeEtiketes(u, { ...vasi, metro: k => k.length * 10, ypsos: 30 });
  assert.deepEqual([alli.w, alli.h], [42, 36], 'η επιλογή μετρά');
  // Ψηλή ετικέτα που δεν χωρά στον καμβά: η παράμετρος αλλάζει και το αποτέλεσμα της επιλογής.
  assert.equal(epilexeEtiketes(u, { ...vasi, H: 30, proboli: proboli(200, 15), ypsos: 30 }).length, 0);
  assert.equal(epilexeEtiketes(u, { ...vasi, H: 30, proboli: proboli(200, 15) }).length, 1);
});
