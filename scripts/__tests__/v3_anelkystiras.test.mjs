// ΚΙΝ-03 (εισιτήριο 710): ο ανελκυστήρας κινείται στο 3D και σταματά ακριβώς σε κάθε όροφο.
// Συνθετικά fixtures (ADR-0007), πραγματικό three του vendor, χωρίς browser. Το `arth` όπως το γράφει η `glb-arthroseis`.
import './v3_three.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const A = await import('../../public/v3/anelkystiras.js');

// Όροφοι του ευρετηρίου: υπόγειο −3,00 (έξω από τα όρια της άρθρωσης), ισόγειο 0, 1ος 3,20, 2ος 6,40, 3ος 9,60.
const OROFOI = [
  { id: '-1', onoma: 'Υπόγειο', stathmes: { FFL: -3, L: -3.05 } },
  { id: '0', onoma: 'Ισόγειο', stathmes: { FFL: 0, L: -0.05 } },
  { id: '1', onoma: '1ος', stathmes: { L: 3.2 } },               // χωρίς FFL: η L
  { id: '2', onoma: '2ος', stathmes: { L: 6.4, tomi: 99 } },     // η τομή δεν είναι στάθμη δαπέδου: αγνοείται
  { id: '3', onoma: '3ος', stathmes: { FFL: 9.6 } },
];
const PRISMATIC = (extra = {}) => [{ JointType: 'PRISMATIC', AxisLocation: [2, 0, 2], AxisDirection: [0, 1, 0], LowerLimit: 0, UpperLimit: 9.6, DefaultValue: 0, Mode: 'ANOIGMA', ...extra }];

function feats() {
  return [
    // 0: ο θάλαμος· το δάπεδό του 2 εκ. πάνω από το ισόγειο (η στάση αναφοράς είναι η πιο κοντινή στάθμη, όχι το bb)
    { n: 'ΘΑΛΑΜΟΣ', ifc: 'IfcTransportElement.ELEVATOR', gid: 'GID-THAL', arth: PRISMATIC(), bb: [1, 0.02, 1, 3, 2.3, 3] },
    // 1: μέρος του θαλάμου (IfcRelAggregates): κινείται μαζί
    { n: 'ΚΑΘΡΕΦΤΗΣ', ifc: 'IfcBuildingElementPart', gid: 'GID-KATHR', goneas: 'GID-THAL', bb: [1.1, 1, 1.1, 1.2, 2, 1.2] },
    // 2: το φρέαρ: ποτέ δεν κινείται
    { n: 'ΦΡΕΑΡ', ifc: 'IfcWall', gid: 'GID-FREAR', bb: [0.8, -3, 0.8, 3.2, 12, 3.2] },
    // 3: ανελκυστήρας χωρίς άρθρωση
    { n: 'ΑΝΕΛΚ_ΓΥΜΝΟΣ', ifc: 'IfcTransportElement.ELEVATOR', gid: 'GID-GYMNOS', bb: [10, 0, 1, 12, 2.3, 3] },
    // 4: ανελκυστήρας με οριζόντια ολίσθηση: δεν είναι κατακόρυφος
    { n: 'ΑΝΕΛΚ_ΠΛΑΓΙΟΣ', ifc: 'IfcTransportElement.ELEVATOR', gid: 'GID-PLAGIOS', arth: PRISMATIC({ AxisDirection: [1, 0, 0] }), bb: [20, 0, 1, 22, 2.3, 3] },
    // 5: κυλιόμενη σκάλα: όχι ανελκυστήρας
    { n: 'ΚΥΛΙΟΜΕΝΗ', ifc: 'IfcTransportElement.ESCALATOR', gid: 'GID-ESC', arth: PRISMATIC(), bb: [30, 0, 1, 32, 2.3, 3] },
  ];
}
function plegma(f) {
  const pos = [], fid = [];
  f.forEach((x, i) => {
    const b = x.bb;
    for (const px of [b[0], b[3]]) for (const py of [b[1], b[4]]) for (const pz of [b[2], b[5]]) { pos.push(px - 10, py, pz + 3); fid.push(i); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('fid', new THREE.Float32BufferAttribute(fid, 1));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  m.position.set(10, 0, -3);          // μετατοπισμένος κόμβος: δοκιμάζεται ο μετασχηματισμός
  m.updateMatrixWorld(true);
  return m;
}
const katoY = (mesh, index) => {
  const fa = mesh.geometry.getAttribute('fid'), p = mesh.geometry.getAttribute('position'), v = new THREE.Vector3();
  let y = Infinity;
  for (let i = 0; i < fa.count; i++) if (fa.getX(i) === index) y = Math.min(y, v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld).y);
  return y;
};
function v3Pseftiko({ f = feats(), orofoi = OROFOI } = {}) {
  const FL = new Map(), m = plegma(f), kare = [];
  const v3 = { euretirio: { orofoi }, eswteriko: { FL }, sxediase() { kare.push(katoY(m, 0)); } };
  FL.set('0', { id: '0', feats: f, meshes: [m] });
  return { v3, m, FL, kare, f };
}
function rafPseftiko() {
  const oura = []; let tora = 0;
  const raf = cb => { oura.push(cb); };
  const trexe = () => { let n = 0; while (oura.length && n++ < 5000) { tora += 16; oura.shift()(tora); } return n; };
  return { raf, trexe, oura };
}
const EPS = 1e-5;

test('στάθμη ορόφου: FFL, αλλιώς L· μόνο τομή ή τίποτα ⇒ null (Κ-099)', () => {
  assert.deepEqual(OROFOI.map(A.stathmiOrofou), [-3, 0, 3.2, 6.4, 9.6]);
  assert.equal(A.stathmiOrofou({ stathmes: { tomi: 7.4 } }), null);
  assert.equal(A.stathmiOrofou({ stathmes: {} }), null);
  assert.equal(A.stathmiOrofou({}), null);
});

test('στάσεις = στάθμες των ορόφων μέσα στα όρια της άρθρωσης (το υπόγειο έξω)', () => {
  const r = A.vresAnelkystires(feats());
  const st = A.staseisAnelkystira({ arthrosi: r.anelkystires[0].arthrosi, vasi: 0.02, ypopsifies: A.stathmesOrofon(OROFOI) });
  assert.deepEqual(st.map(s => s.onoma), ['Ισόγειο', '1ος', '2ος', '3ος']);
  assert.deepEqual(st.map(s => +s.q.toFixed(9)), [0, 3.2, 6.4, 9.6]);
  assert.deepEqual(st.map(s => +s.t.toFixed(9)), [0, +(1 / 3).toFixed(9), +(2 / 3).toFixed(9), 1]);
});

test('στάσεις: θάλαμος χτισμένος στον 3ο με άξονα προς τα κάτω· `Stops` της άρθρωσης έχουν προτεραιότητα', () => {
  const [kato] = A.vresAnelkystires([{ n: 'Θ', ifc: 'IfcTransportElement.ELEVATOR', gid: 'G', bb: [0, 9.6, 0, 1, 12, 1],
    arth: PRISMATIC({ AxisDirection: [0, -1, 0], LowerLimit: 0, UpperLimit: 9.6 }) }]).anelkystires;
  const st = A.staseisAnelkystira({ arthrosi: kato.arthrosi, vasi: 9.6, ypopsifies: A.stathmesOrofon(OROFOI) });
  assert.deepEqual(st.map(s => s.onoma), ['Ισόγειο', '1ος', '2ος', '3ος']);
  assert.deepEqual(st.map(s => +s.q.toFixed(9)), [9.6, 6.4, 3.2, 0]);   // q κατά τον άξονα (προς τα κάτω)
  assert.equal(A.timiIfc(kato.arthrosi), 0);

  const staseis = A.staseisApoArth({ Stops: [0, 6.4] }, OROFOI);
  assert.deepEqual(staseis.map(s => s.onoma), ['Ισόγειο', '2ος']);
  assert.equal(A.staseisApoArth({}, OROFOI), null);
});

test('στάσεις: όροφοι ανακατεμένοι ⇒ ταξινομημένες· όροφοι < 2 εκ. ⇒ μία στάση· Stops διπλότυπα / ανακατεμένα', () => {
  const arthrosi = A.vresAnelkystires(feats()).anelkystires[0].arthrosi;
  const anak = [OROFOI[4], OROFOI[2], OROFOI[1], OROFOI[3]];
  const st = A.staseisAnelkystira({ arthrosi, vasi: 0.02, ypopsifies: A.stathmesOrofon(anak) });
  assert.deepEqual(st.map(s => s.onoma), ['Ισόγειο', '1ος', '2ος', '3ος']);

  const konta = A.stathmesOrofon([OROFOI[1], { id: '0b', onoma: 'Ημιώροφος', stathmes: { FFL: 0.015 } }, OROFOI[2]]);
  assert.deepEqual(konta.map(x => x.onoma), ['Ισόγειο', '1ος']);

  const stops = A.staseisApoArth({ Stops: [6.4, 0, 3.2, 0, 6.41] }, OROFOI);
  const st2 = A.staseisAnelkystira({ arthrosi, vasi: 0.02, ypopsifies: stops });
  assert.deepEqual(st2.map(s => s.ypsos), [0, 3.2, 6.4]);
  assert.deepEqual(st2.map(s => s.onoma), ['Ισόγειο', '1ος', '2ος']);
});

test('στάσεις: όριο μέσα στην ανοχή (1 εκ.) κρατά τη στάση· πιο έξω την κόβει', () => {
  const r = l => A.staseisAnelkystira({ arthrosi: A.vresAnelkystires([{ ...feats()[0], arth: PRISMATIC({ UpperLimit: l }) }]).anelkystires[0].arthrosi,
    vasi: 0.02, ypopsifies: A.stathmesOrofon(OROFOI) }).map(s => s.onoma);
  assert.deepEqual(r(9.595), ['Ισόγειο', '1ος', '2ος', '3ος']);
  assert.deepEqual(r(9.5), ['Ισόγειο', '1ος', '2ος']);
});

test('Stops: [] ⇒ στάσεις από τους ορόφους· θέση του IFC έξω από τα όρια ⇒ χωρίς κίνηση, με λόγο', () => {
  assert.equal(A.staseisApoArth({ Stops: [] }, OROFOI), null);
  const f = feats();
  f[0] = { ...f[0], arth: PRISMATIC({ Stops: [] }) };
  const { v3 } = v3Pseftiko({ f });
  const c = A.anelkystiresOrofon({ THREE, v3 });
  assert.deepEqual(c.anelkystires()[0].staseis.map(s => s.onoma), ['Ισόγειο', '1ος', '2ος', '3ος']);

  const g = feats();
  g[0] = { ...g[0], arth: PRISMATIC({ LowerLimit: 1, UpperLimit: 9.6 }) };
  const r = A.vresAnelkystires(g);
  assert.equal(r.anelkystires.length, 0);
  assert.equal(r.choris.find(x => x.gid === 'GID-THAL')?.logos, A.IFC_EKTOS_ORION);
  assert.equal(A.vresAnelkystires([{ ...g[0], arth: PRISMATIC({ LowerLimit: 0.005 }) }]).anelkystires.length, 1, 'μέσα στην ανοχή');
});

test('αλλαγή κατεύθυνσης στη μέση: τέλος ακριβώς στο ισόγειο, καμία υπέρβαση· ▲ / ▼ ανάμεσα σε στάσεις', () => {
  const { v3, m, kare } = v3Pseftiko(), R = rafPseftiko();
  const c = A.anelkystiresOrofon({ THREE, v3, raf: R.raf, msAnaOrofo: 400 });
  c.stasi(3);
  for (let i = 0; i < 20; i++) R.oura.shift()?.(16 * (i + 1));
  const mesi = katoY(m, 0);
  assert.ok(mesi > 0.02 + EPS && mesi < 9.62 - EPS, `στη μέση: ${mesi}`);
  kare.length = 0;
  c.stasi(0); R.trexe();
  assert.ok(Math.abs(katoY(m, 0) - 0.02) < EPS, `ακριβώς στο ισόγειο: ${katoY(m, 0)}`);
  assert.ok(Math.min(...kare) >= 0.02 - EPS, 'καμία υπέρβαση κάτω από το ισόγειο');

  // ▲ / ▼ ενώ ο θάλαμος είναι ανάμεσα σε στάσεις (σε κίνηση): μετρούν από τη στάση-στόχο, όχι από τη θέση
  const d = v3Pseftiko(), R2 = rafPseftiko();
  const c2 = A.anelkystiresOrofon({ THREE, v3: d.v3, raf: R2.raf, msAnaOrofo: 400 });
  c2.stasi(3);
  let i = 0;
  while (katoY(d.m, 0) < 4.5 && R2.oura.length) R2.oura.shift()(16 * ++i);
  const y = katoY(d.m, 0);
  assert.ok(y > 3.22 && y < 6.42, `ανάμεσα στον 1ο και τον 2ο: ${y}`);
  assert.equal(c2.trexousaStasi(), 3, 'ο στόχος είναι ο 3ος');
  assert.equal(c2.kato().onoma, '2ος', '▼ από τον στόχο: μία κάτω');
  assert.equal(c2.pano().onoma, '3ος', '▲ από τον νέο στόχο: μία πάνω');
  assert.equal(c2.kato().onoma, '2ος');
  R2.trexe();
  assert.ok(Math.abs(katoY(d.m, 0) - 6.42) < EPS);
});

test('αναγνώριση: μόνο ELEVATOR με κατακόρυφη ολίσθηση κινείται· μέρη από goneas· οι υπόλοιποι με λόγο', () => {
  const f = feats();
  assert.deepEqual(f.map(A.einaiAnelkystiras), [true, false, false, true, true, false]);
  const r = A.vresAnelkystires(f);
  assert.deepEqual(r.anelkystires.map(a => [a.gid, a.meri, a.vasi]), [['GID-THAL', [1], 0.02]]);
  assert.deepEqual(r.choris.map(c => c.gid), ['GID-GYMNOS', 'GID-PLAGIOS']);
  assert.equal(r.choris[0].logos, A.XORIS_ARTHROSI);
  assert.match(r.choris[1].logos, /κατακόρυφο/);
});

test('κίνηση: ομαλή, μονότονη, καμία υπέρβαση, τέλος ακριβώς στη στάθμη· μέρος μαζί, φρέαρ ακίνητο', () => {
  const { v3, m, kare } = v3Pseftiko(), R = rafPseftiko();
  const c = A.anelkystiresOrofon({ THREE, v3, raf: R.raf, msAnaOrofo: 400 });
  c.metaXtisimo();
  assert.equal(c.plithos(), 1);
  assert.deepEqual(c.anelkystires()[0].staseis.map(s => s.onoma), ['Ισόγειο', '1ος', '2ος', '3ος']);
  assert.equal(c.trexousaStasi(), 0);
  assert.equal(c.stasi(2).onoma, '2ος');
  assert.equal(c.trexousaStasi(), 2);
  assert.ok(c.kineitai());
  kare.length = 0;
  assert.ok(R.trexe() > 5, 'πολλά καρέ');
  assert.ok(!c.kineitai());
  for (let i = 1; i < kare.length; i++) assert.ok(kare[i] >= kare[i - 1] - EPS, `μονότονη: καρέ ${i}`);
  assert.ok(Math.max(...kare) <= 0.02 + 6.4 + EPS, 'καμία υπέρβαση');
  assert.ok(Math.abs(katoY(m, 0) - (0.02 + 6.4)) < EPS, `ακριβώς στη στάθμη: ${katoY(m, 0)}`);
  assert.ok(Math.abs(c.metatopisi() - 6.4) < 1e-9);
  assert.ok(Math.abs(katoY(m, 1) - (1 + 6.4)) < EPS, 'ο καθρέφτης ακολουθεί');
  assert.ok(Math.abs(katoY(m, 2) - (-3)) < EPS, 'το φρέαρ δεν κινείται');

  // κάτω, ως το ισόγειο: ξανά ακριβώς στη στάθμη
  c.stasi(0); R.trexe();
  assert.ok(Math.abs(katoY(m, 0) - 0.02) < EPS);
});

test('▲ / ▼: μία στάση τη φορά, κόβεται στα άκρα· μειωμένη κίνηση ή χωρίς raf = αμέσως', () => {
  let meiomeni = true;
  const { v3, m } = v3Pseftiko(), R = rafPseftiko();
  const c = A.anelkystiresOrofon({ THREE, v3, raf: R.raf, meiomeni: () => meiomeni });
  assert.equal(c.kato().onoma, 'Ισόγειο');               // ήδη στο κάτω άκρο
  assert.equal(c.pano().onoma, '1ος');
  assert.equal(R.oura.length, 0, 'χωρίς raf με μειωμένη κίνηση');
  assert.ok(Math.abs(katoY(m, 0) - 3.22) < EPS);
  c.pano(); c.pano();
  assert.equal(c.pano().onoma, '3ος');                    // κόβεται στο πάνω άκρο
  assert.ok(Math.abs(katoY(m, 0) - 9.62) < EPS);
  meiomeni = false;
  assert.equal(c.kato().onoma, '2ος');
  assert.ok(R.oura.length > 0, 'ομαλά με raf');
  R.trexe();
  assert.ok(Math.abs(katoY(m, 0) - 6.42) < EPS);

  const e = v3Pseftiko();
  const c2 = A.anelkystiresOrofon({ THREE, v3: e.v3 });  // χωρίς raf
  c2.stasi(3);
  assert.ok(Math.abs(katoY(e.m, 0) - 9.62) < EPS);
});

test('ξαναφορτωμένος όροφος: ο θάλαμος μένει στη στάση του· λίστα χωρίς κίνηση με όροφο', () => {
  const d = v3Pseftiko();
  const c = A.anelkystiresOrofon({ THREE, v3: d.v3 });
  c.stasi(1);
  const nea = plegma(d.f);
  d.FL.set('0', { id: '0', feats: d.f, meshes: [nea] });
  c.metaXtisimo();
  assert.ok(Math.abs(katoY(nea, 0) - 3.22) < EPS, `νέο πλέγμα στη στάση: ${katoY(nea, 0)}`);
  c.stasi(0);
  assert.ok(Math.abs(katoY(nea, 0) - 0.02) < EPS);
  assert.deepEqual(c.choris().map(x => [x.orofos, x.gid]), [['0', 'GID-GYMNOS'], ['0', 'GID-PLAGIOS']]);
});

test('χωρίς πηγή (Κ-099): χωρίς άρθρωση ή με μία στάση τίποτα δεν κινείται', () => {
  const f = feats().map(x => (x.gid === 'GID-THAL' ? { ...x, arth: undefined } : x));
  const { v3, m } = v3Pseftiko({ f });
  const c = A.anelkystiresOrofon({ THREE, v3 });
  assert.equal(c.plithos(), 0);
  assert.equal(c.stasi(2), null);
  assert.equal(c.pano(), null);
  assert.ok(Math.abs(katoY(m, 0) - 0.02) < EPS);
  assert.ok(c.choris().some(x => x.gid === 'GID-THAL' && x.logos === A.XORIS_ARTHROSI));

  const mono = v3Pseftiko({ orofoi: [OROFOI[1]] });
  const c2 = A.anelkystiresOrofon({ THREE, v3: mono.v3 });
  assert.equal(c2.plithos(), 0);
  assert.ok(c2.choris().some(x => x.gid === 'GID-THAL' && /δύο στάσεις/.test(x.logos)));
});

// ─── Διεπαφή (anelkystiras_ui.js) με ψεύτικο DOM και τον πραγματικό ελεγκτή ─────────────────────────────────────────────
const U = await import('../../public/v3/anelkystiras_ui.js');
const stoixeio = (tag, props = {}) => ({
  tag, hidden: false, disabled: false, textContent: '', value: '', paidia: [],
  replaceChildren(...l) { this.paidia = l; },
  ...props,
});
const docPs = { createElement: tag => stoixeio(tag) };
function omada() {
  const pano = stoixeio('button'), kato = stoixeio('button'), sel = stoixeio('select'), out = stoixeio('output');
  const summary = stoixeio('summary'), ul = stoixeio('ul');
  const d = stoixeio('details', { querySelector: s => (s === 'summary' ? summary : ul) });
  const pinakas = { select: sel, output: out, details: d, '[data-kinisi="pano"]': pano, '[data-kinisi="kato"]': kato };
  return stoixeio('div', { ownerDocument: docPs, pano, kato, sel, out, d, summary, querySelector: s => pinakas[s] });
}

test('διεπαφή: επιλογή με τις στάσεις, ▲ / ▼ / select κινούν και ενημερώνουν· άκρα απενεργοποιούν το κουμπί', () => {
  const { v3, m } = v3Pseftiko(), el = omada();
  const c = A.anelkystiresOrofon({ THREE, v3 });     // χωρίς raf: αμέσως
  const enimerose = U.syndeseAnelkystira(el, c);
  enimerose();
  assert.equal(el.hidden, false);
  assert.deepEqual([el.pano, el.kato, el.sel, el.out].map(x => x.hidden), [false, false, false, false]);
  assert.deepEqual(el.sel.paidia.map(o => o.textContent), ['Ισόγειο (+0,00)', '1ος (+3,20)', '2ος (+6,40)', '3ος (+9,60)']);
  assert.equal(el.sel.value, '0');
  assert.equal(el.kato.disabled, true);
  assert.equal(el.pano.disabled, false);
  assert.equal(el.out.textContent, 'Ισόγειο');
  el.pano.onclick();
  assert.equal(el.sel.value, '1');
  assert.equal(el.out.textContent, '1ος');
  assert.ok(Math.abs(katoY(m, 0) - 3.22) < EPS);
  el.sel.value = '3'; el.sel.onchange();
  assert.equal(el.pano.disabled, true);
  assert.ok(Math.abs(katoY(m, 0) - 9.62) < EPS);
  el.kato.onclick();
  assert.equal(el.out.textContent, '2ος');
  // WCAG 2.4.3: το ▼ έχει την εστίαση και απενεργοποιείται στο ισόγειο ⇒ η εστίαση πάει στην επιλογή, δεν χάνεται
  let estiasi = el.kato;
  docPs.activeElement = el.kato;
  el.sel.focus = () => { estiasi = el.sel; };
  el.kato.onclick(); el.kato.onclick();
  assert.equal(el.kato.disabled, true);
  assert.equal(estiasi, el.sel);
  delete docPs.activeElement;
  assert.equal(el.d.hidden, false);
  assert.equal(el.summary.textContent, 'Χωρίς πηγή (2)');
});

test('διεπαφή (εισιτήριο 724): θάλαμος χωρίς άρθρωση ⇒ κανένα κουμπί που δεν κάνει τίποτα, μόνο το «Χωρίς πηγή»', () => {
  const { v3 } = v3Pseftiko({ orofoi: [OROFOI[1]] }), el = omada();
  const c = A.anelkystiresOrofon({ THREE, v3 });
  U.syndeseAnelkystira(el, c)();
  assert.equal(c.plithos(), 0);
  assert.equal(el.hidden, false);
  assert.deepEqual([el.pano, el.kato, el.sel, el.out].map(x => x.hidden), [true, true, true, true]);
  assert.equal(el.d.hidden, false);
  assert.match(el.summary.textContent, /^Χωρίς πηγή \([1-9]/);
});

test('διεπαφή: χωρίς κανέναν ανελκυστήρα η ομάδα κρύβεται· syndeseAnelkystiraSelida δένει στο orofoi', async () => {
  const f = feats().filter(x => !/^IfcTransportElement/.test(x.ifc));
  const { v3 } = v3Pseftiko({ f }), el = omada();
  const akroates = [];
  v3.on = (t, fn) => akroates.push([t, fn]);
  v3.off = (t, fn) => { const i = akroates.findIndex(x => x[1] === fn); if (i >= 0) akroates.splice(i, 1); };
  const riza = { ownerDocument: docPs, querySelector: s => (s === '#kinAnelk' ? el : null) };
  const r = await U.syndeseAnelkystiraSelida(THREE, v3, riza, { raf: () => {}, meiomeni: () => true });
  assert.equal(el.hidden, true);
  assert.deepEqual(akroates.map(x => x[0]), ['orofoi']);
  r.katastrofi();
  assert.equal(akroates.length, 0);
  assert.equal(U.keimenoStasis({ onoma: 'Υπόγειο', ypsos: -3 }), 'Υπόγειο (−3,00)');
});

test('stasi(i): δείκτης έξω από τα όρια κόβεται στα άκρα, δεκαδικός στρογγυλεύεται, μη αριθμός ⇒ η χαμηλότερη', () => {
  const { v3, m } = v3Pseftiko();
  const c = A.anelkystiresOrofon({ THREE, v3 });   // χωρίς raf: αμέσως
  assert.equal(c.stasi(99).onoma, '3ος');
  assert.ok(Math.abs(katoY(m, 0) - 9.62) < EPS);
  assert.equal(c.stasi(-5).onoma, 'Ισόγειο');
  assert.equal(c.stasi(1.6).onoma, '2ος');
  assert.equal(c.stasi(1.4).onoma, '1ος');
  assert.equal(c.stasi('2').onoma, '2ος');
  assert.equal(c.stasi('x').onoma, 'Ισόγειο');
  assert.equal(c.stasi(undefined).onoma, 'Ισόγειο');
  assert.equal(c.trexousaStasi(), 0);
});

test('▲ / ▼ όταν η θέση του IFC δεν είναι στάση (διπλότυπη στάθμη): η επόμενη προς τη φορά ΣΤΟ ΥΨΟΣ, ή null· και με άξονα προς τα κάτω', () => {
  const me = (Stops, extra = {}) => {
    const f = feats();
    f[0] = { ...f[0], arth: PRISMATIC({ Stops, ...extra }) };
    const c = A.anelkystiresOrofon({ THREE, v3: v3Pseftiko({ f }).v3 });
    assert.equal(c.trexousaStasi(), null, 'η θέση του IFC δεν είναι στάση');
    return c;
  };
  // Άξονας προς τα πάνω: η στάθμη 0,02 (δάπεδο θαλάμου) πέφτει ως διπλότυπο της 0,035 ⇒ όλες οι στάσεις πάνω από τον θάλαμο.
  let c = me([0.035, 0.02, 3.2]);
  assert.deepEqual(c.anelkystires()[0].staseis.map(s => s.ypsos), [0.035, 3.2]);
  assert.equal(c.kato(), null, '▼: καμία στάση από κάτω');
  assert.equal(c.trexousaStasi(), null, 'καμία κίνηση');
  assert.equal(c.pano().ypsos, 0.035, '▲: η αμέσως πάνω');
  assert.equal(c.trexousaStasi(), 0);

  // Άξονας προς τα κάτω (το t μεγαλώνει προς τα κάτω): η 0,02 διπλότυπο της 0,005 ⇒ όλες οι στάσεις κάτω από τον θάλαμο.
  const kato = { AxisDirection: [0, -1, 0] };
  c = me([0.005, 0.02, -3], kato);
  assert.deepEqual(c.anelkystires()[0].staseis.map(s => s.ypsos), [-3, 0.005]);
  assert.equal(c.pano(), null, '▲: καμία στάση από πάνω (όχι προς τα κάτω)');
  assert.equal(c.kato().ypsos, 0.005, '▼: η αμέσως κάτω, όχι η πιο μακρινή');
  assert.equal(c.trexousaStasi(), 1);
});

test('δύο θάλαμοι χωρίς GlobalId: ο καθένας έχει δική του θέση και επιλέγεται χωριστά', () => {
  const thal = x => ({ n: `ΘΑΛ-${x}`, ifc: 'IfcTransportElement.ELEVATOR', arth: PRISMATIC(), bb: [x, 0.02, 1, x + 2, 2.3, 3] });
  const { v3, m } = v3Pseftiko({ f: [thal(1), thal(10)] });
  const c = A.anelkystiresOrofon({ THREE, v3 });
  const ids = c.anelkystires().map(a => a.gid);
  assert.equal(new Set(ids).size, 2, `διαφορετικά κλειδιά: ${ids}`);
  assert.ok(ids.every(Boolean));
  c.stasi(1);
  assert.deepEqual([katoY(m, 0), katoY(m, 1)].map(y => +y.toFixed(3)), [3.22, 0.02], 'κινείται μόνο ο πρώτος');
  assert.equal(c.epilexe(ids[1]), ids[1]);
  c.stasi(2);
  assert.deepEqual([katoY(m, 0), katoY(m, 1)].map(y => +y.toFixed(3)), [3.22, 6.42], 'μετά την επιλογή μόνο ο δεύτερος');
});

test('epilexe: άγνωστο gid δεν αλλάζει την επιλογή· null ⇒ ο πρώτος', () => {
  const f = feats();
  f.push({ n: 'ΘΑΛ-2', ifc: 'IfcTransportElement.ELEVATOR', gid: 'GID-2', arth: PRISMATIC(), bb: [40, 0.02, 1, 42, 2.3, 3] });
  const c = A.anelkystiresOrofon({ THREE, v3: v3Pseftiko({ f }).v3 });
  assert.equal(c.epilexe('GID-2'), 'GID-2');
  assert.equal(c.epilexe('ΑΓΝΩΣΤΟ'), 'GID-2');
  assert.equal(c.epilegmenos(), 'GID-2');
  assert.equal(c.epilexe(null), 'GID-THAL');
});

test('όροφος που έφυγε ή ξαναφορτώνει στη μέση της κίνησης: το παλιό πλέγμα δεν ξαναγράφεται, το νέο φτάνει στη στάση', () => {
  const d = v3Pseftiko(), R = rafPseftiko();
  const c = A.anelkystiresOrofon({ THREE, v3: d.v3, raf: R.raf });
  c.stasi(3);
  for (let i = 0; i < 20; i++) R.oura.shift()(16 * (i + 1));
  const sti = katoY(d.m, 0);
  assert.ok(sti > 0.02 && sti < 9.62, `στη μέση: ${sti}`);
  d.FL.delete('0');
  R.oura.shift()(16 * 21);
  assert.equal(katoY(d.m, 0), sti, 'το πλέγμα του ορόφου που έφυγε μένει όπως ήταν');
  const nea = plegma(d.f);
  d.FL.set('0', { id: '0', feats: d.f, meshes: [nea] });
  c.metaXtisimo();
  R.oura.shift()(16 * 22);
  const sti2 = katoY(nea, 0), trito = plegma(d.f);
  d.FL.set('0', { id: '0', feats: d.f, meshes: [trito] });   // νέα φόρτωση, πριν το μάθει ο ελεγκτής
  R.oura.shift()(16 * 23);
  assert.equal(katoY(nea, 0), sti2, 'ίδιος όροφος, παλιό πλέγμα: δεν ξαναγράφεται');
  c.metaXtisimo();
  R.trexe();
  assert.ok(Math.abs(katoY(trito, 0) - 9.62) < EPS, `νέο πλέγμα στη στάση: ${katoY(trito, 0)}`);
  assert.equal(katoY(d.m, 0), sti);
});

test('katastrofi στη μέση της κίνησης: κανένα άλλο καρέ ή σχεδίαση, καμία κίνηση μετά· το καλεί και η σύνδεση της σελίδας', async () => {
  const d = v3Pseftiko(), R = rafPseftiko();
  const { syndeseAnelkystiraSelida } = await import('../../public/v3/anelkystiras_ui.js');
  const s = await syndeseAnelkystiraSelida(THREE, d.v3, null, { raf: R.raf, meiomeni: () => false, modul: Promise.resolve(A) });
  s.c.stasi(3);
  R.oura.shift()(16);
  const sti = katoY(d.m, 0), kare = d.kare.length;
  s.katastrofi();
  assert.equal(R.trexe(), 1, 'το καρέ που περίμενε δεν ζητά άλλο');
  assert.deepEqual([katoY(d.m, 0), d.kare.length], [sti, kare]);
  assert.deepEqual([s.c.stasi(0), s.c.pano(), s.c.plithos(), s.c.kineitai()], [null, null, 0, false]);
  s.c.metaXtisimo();
  assert.equal(d.kare.length, kare);
});
