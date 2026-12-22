// ΘΕΜ-ΚΑΡΦ-ΟΜΑΔΕΣ: ορατότητα καρφίτσων («Όλα» / «Μόνο επιλεγμένο» / «Κανένα», κοινή 2D-3D, μνήμη στον browser) και
// ομαδοποίηση σε συντεταγμένες οθόνης (καθαρή, ντετερμινιστική), στο 3D (karfitses.js) και στην κάτοψη (themata_katopsis.js).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { omadopoiisi, epeigousaKatastasi, etiketaOmadas, periorismos, AKTINA_OMADAS } = await import('../../public/v3/omades_karfitson.js');
const O = await import('../../public/v3/oratotita_karfitson.js');
const { oratotitaKarfitsonUI } = await import('../../public/v3/oratotita_karfitson_ui.js');
const { karfitses, XROMATA_KATASTASIS, KEIMENO_KATASTASIS, antithesi } = await import('../../public/v3/karfitses.js');
const TK = await import('../../public/v3/themata_katopsis.js');
const { plaisioEstiasis } = await import('../../public/v3/ergaleia_katopsis.js');
const { KATASTASEIS } = await import('../../public/v3/themata.js');
const { kameres, valeAnalogia } = await import('../../public/v3/kamera.js');
const M = await import('../../public/v3/index.js');

// --- καθαρή ομαδοποίηση
test('ομαδοποίηση: < 28 px = μία ομάδα, μακριά = χωριστά, κέντρο = μέσος όρος', () => {
  assert.equal(AKTINA_OMADAS, 28);
  const o = omadopoiisi([{ guid: 'a', x: 0, y: 0 }, { guid: 'b', x: 20, y: 0 }, { guid: 'c', x: 200, y: 200 }, { guid: 'd', x: 27.9, y: 0 }]);
  assert.deepEqual(o.map(g => [g.n, g.meli.map(m => m.guid)]), [[3, ['a', 'b', 'd']], [1, ['c']]]);
  assert.ok(Math.abs(o[0].x - 47.9 / 3) < 1e-9);
  assert.equal(omadopoiisi([{ guid: 'a', x: 0, y: 0 }, { guid: 'b', x: 28, y: 0 }]).length, 2, 'ακριβώς 28 px: όχι ομάδα');
  assert.deepEqual(omadopoiisi([{ guid: 'a', x: 0, y: 0 }, { guid: 'b', x: 40, y: 0 }], { aktina: 50 }).map(g => g.n), [2]);
  assert.deepEqual(omadopoiisi([{ guid: 'a', x: NaN, y: 0 }, null, { guid: 'b', x: 1, y: 1 }]).map(g => g.n), [1]);
  assert.deepEqual(omadopoiisi(null), []);
  assert.deepEqual(omadopoiisi([{ guid: 'a', x: 0, y: 0 }, { guid: 'b', x: 1, y: 0 }], { aktina: 0 }).map(g => g.n), [1, 1]);
});

test('ομαδοποίηση: ντετερμινιστική, ανεξάρτητη από τη σειρά εισόδου (και στα όρια του πλέγματος)', () => {
  const s = [];
  let r = 7; const tyx = () => ((r = (r * 48271) % 2147483647) / 2147483647);
  for (let i = 0; i < 300; i++) s.push({ guid: `g${String(i).padStart(3, '0')}`, x: Math.round(tyx() * 800), y: Math.round(tyx() * 600) });
  const kleidi = o => o.map(g => g.meli.map(m => m.guid).join(',')).join(' | ');
  const a = kleidi(omadopoiisi(s)), b = kleidi(omadopoiisi([...s].reverse())), c = kleidi(omadopoiisi([...s].sort((p, q) => p.x - q.x)));
  assert.equal(a, b); assert.equal(a, c);
  const ola = omadopoiisi(s).flatMap(g => g.meli.map(m => m.guid));
  assert.equal(ola.length, 300); assert.equal(new Set(ola).size, 300, 'κάθε καρφίτσα σε ΜΙΑ ομάδα');
  // κάθε μέλος απέχει < ακτίνα από τον σπόρο (πρώτο μέλος κατά y, x)
  for (const g of omadopoiisi(s)) for (const m of g.meli) assert.ok(Math.hypot(m.x - g.meli[0].x, m.y - g.meli[0].y) < 28);
  // σημεία σε γειτονικά κελιά του πλέγματος (27 / 29 px) βρίσκονται
  assert.equal(omadopoiisi([{ guid: 'a', x: 27, y: 27 }, { guid: 'b', x: 29, y: 29 }]).length, 1);
});

test('πιο επείγουσα κατάσταση: Ανοιχτό > Σε εξέλιξη > Προς έλεγχο > Κλειστό· ετικέτα «12 θέματα»', () => {
  assert.equal(epeigousaKatastasi(['Κλειστό', 'Προς έλεγχο']), 'Προς έλεγχο');
  assert.equal(epeigousaKatastasi(['Κλειστό', 'Σε εξέλιξη', 'Ανοιχτό']), 'Ανοιχτό');
  assert.equal(epeigousaKatastasi(['Άγνωστη']), null);
  assert.equal(epeigousaKatastasi([]), null);
  assert.equal(etiketaOmadas(12), '12 θέματα');
  assert.equal(etiketaOmadas(1), '1 θέμα');
});

test('throttle: αμέσως, μετά το πολύ μία ανά διάστημα, με τελική κλήση', () => {
  let t = 0; const xron = []; let n = 0;
  const f = periorismos(() => n++, 100, { xronos: () => t, xronometro: (fn, ms) => { xron.push({ fn, ms }); return xron.length; }, akyrosi: () => {} });
  f(); assert.equal(n, 1);
  t = 30; f(); f(); assert.equal(n, 1); assert.equal(xron.length, 1, 'ένα χρονόμετρο'); assert.equal(xron[0].ms, 70);
  t = 100; xron[0].fn(); assert.equal(n, 2, 'η τελική κλήση δεν χάθηκε');
  t = 250; f(); assert.equal(n, 3);
  f.akyrosi();
});

// --- ορατότητα
test('ορατότητα: «Όλα» / «Μόνο επιλεγμένο» (προεπιλογή) / «Κανένα»', () => {
  const l = [{ guid: 'a' }, { guid: 'b' }, { thema: { guid: 'c' } }];
  assert.equal(O.TROPOS_PROEPILOGI, 'epilegmeno');
  assert.deepEqual(O.oratesKarfitses(l, { tropos: 'ola' }), l);
  assert.deepEqual(O.oratesKarfitses(l, { tropos: 'kanena', epilegmeno: 'a' }), []);
  assert.deepEqual(O.oratesKarfitses(l, { tropos: 'epilegmeno', epilegmeno: 'b' }), [{ guid: 'b' }]);
  assert.deepEqual(O.oratesKarfitses(l, { epilegmeno: 'c' }), [{ thema: { guid: 'c' } }], 'και σε θέματα 3D');
  assert.deepEqual(O.oratesKarfitses(l, {}), [], 'τίποτα επιλεγμένο = καμία');
  assert.deepEqual(O.oratesKarfitses(l, { tropos: 'xyz', epilegmeno: 'a' }), [{ guid: 'a' }], 'άγνωστος τρόπος = προεπιλογή');
  assert.deepEqual(Object.values(O.ETIKETES_TROPON), ['Όλα', 'Μόνο επιλεγμένο', 'Κανένα']);
});

function mnimi() { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; }

test('ορατότητα: κοινή κατάσταση με ακροατές, μνήμη στην αποθήκη, ασφαλής αποτυχία', () => {
  const ap = mnimi(), o = O.neaOratotita({ apothiki: ap }), akoue = [];
  const off = o.on(x => akoue.push(x));
  assert.deepEqual(o.pare(), { tropos: 'epilegmeno', epilegmeno: null });
  assert.equal(o.orise('ola'), true); assert.equal(o.orise('ola'), false); assert.equal(o.orise('xyz'), false);
  assert.equal(ap.m.get(O.KLEIDI_ORATOTITAS), 'ola');
  assert.equal(o.epilexe('g1'), true); assert.equal(o.epilexe('g1'), false);
  assert.deepEqual(akoue, [{ tropos: 'ola', epilegmeno: null }, { tropos: 'ola', epilegmeno: 'g1' }]);
  assert.equal(ap.m.size, 1, 'το επιλεγμένο δεν αποθηκεύεται');
  off(); o.epilexe(null); assert.equal(akoue.length, 2);
  // νέα φόρτωση: θυμάται
  assert.equal(O.neaOratotita({ apothiki: ap }).tropos(), 'ola');
  // αποθήκη που αρνείται / άκυρη τιμή = προεπιλογή, χωρίς σφάλμα
  const arnisi = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceeded'); } };
  const x = O.neaOratotita({ apothiki: arnisi });
  assert.equal(x.tropos(), 'epilegmeno'); assert.equal(x.orise('kanena'), true);
  assert.equal(O.diavaseOratotita({ getItem: () => 'skoupidia' }), null);
  assert.equal(O.diavaseOratotita(null), null);
  // syndeseApothiki: η σελίδα δίνει τον localStorage αργότερα
  const y = O.neaOratotita(), n = []; y.on(z => n.push(z.tropos));
  assert.equal(y.syndeseApothiki(ap), true); assert.equal(y.tropos(), 'ola'); assert.deepEqual(n, ['ola']);
  assert.equal(y.syndeseApothiki(mnimi()), false);
  assert.equal(O.oratotitaKarfitson.tropos(), 'epilegmeno', 'κοινή κατάσταση: προεπιλογή');
});

// --- ψεύτικο έγγραφο (όπως v3_karfitses.test.mjs)
function eggrafo() {
  const doc = { defaultView: { matchMedia: () => ({ matches: false }) } };
  doc.createElement = tag => {
    const e = new EventTarget();
    Object.assign(e, { tagName: tag.toUpperCase(), style: {}, dataset: {}, attrs: {}, paidia: [], goneas: null, hidden: false, textContent: '', title: '', ownerDocument: doc });
    e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
    e.getAttribute = k => e.attrs[k] ?? null;
    e.append = (...p) => { for (const x of p) { if (x.goneas) x.remove(); x.goneas = e; e.paidia.push(x); } };
    e.remove = () => { if (e.goneas) e.goneas.paidia = e.goneas.paidia.filter(x => x !== e); e.goneas = null; };
    Object.defineProperty(e, 'firstChild', { get: () => e.paidia[0] ?? null });
    return e;
  };
  return doc;
}
const klik = b => b.dispatchEvent(Object.assign(new Event('click'), { stopPropagation() {} }));

test('UI: τρία κουμπιά με aria-pressed, ελληνικά, οδηγούν την κοινή κατάσταση και ακολουθούν τις αλλαγές', () => {
  const doc = eggrafo(), d = doc.createElement('div'), o = O.neaOratotita();
  const ui = oratotitaKarfitsonUI(d, { oratotita: o });
  const r = d.paidia[0];
  assert.equal(r.getAttribute('role'), 'group'); assert.equal(r.getAttribute('aria-label'), 'Καρφίτσες θεμάτων');
  const k = r.paidia.filter(x => x.tagName === 'BUTTON');
  assert.deepEqual(k.map(b => b.textContent), ['Όλα', 'Μόνο επιλεγμένο', 'Κανένα']);
  assert.deepEqual(k.map(b => b.getAttribute('aria-pressed')), ['false', 'true', 'false']);
  klik(k[0]);
  assert.equal(o.tropos(), 'ola');
  assert.deepEqual(k.map(b => b.getAttribute('aria-pressed')), ['true', 'false', 'false']);
  o.orise('kanena');
  assert.deepEqual(k.map(b => b.getAttribute('aria-pressed')), ['false', 'false', 'true']);
  assert.ok(antithesi('#0b57d0', '#ffffff') >= 4.5);
  ui.katastrofi();
  assert.equal(d.paidia.length, 0);
  o.orise('ola');   // κανένας ακροατής πια
});

// --- 3D
const BB = { '1#0': [0, 3, 0, 1, 6, 1], '1#1': [0.6, 3, 0.6, 1.6, 6, 1.6], '1#2': [40, 3, 40, 41, 6, 41] };
const GID = { G0: [{ orofos: '1', id: 0 }], G1: [{ orofos: '1', id: 1 }], G2: [{ orofos: '1', id: 2 }] };
const vres = g => GID[g] ?? [];
const thema = (guid, katastasi, stoixeia) => ({ v: 1, thema: { guid, titlos: `Θέμα ${guid}`, katastasi, stoixeia } });
function neoCtx() {
  const doc = eggrafo(), goneas = doc.createElement('div');
  const canvas = { ownerDocument: doc, parentElement: goneas, clientWidth: 800, clientHeight: 600, offsetLeft: 0, offsetTop: 0 };
  const k = kameres(); valeAnalogia(k, 4 / 3);
  const camera = k.orthografiki; camera.position.set(20, 50, 20); camera.lookAt(20, 0, 20); camera.zoom = 1 / 30; camera.updateProjectionMatrix();
  const estiaseis = [], gegonota = [];
  let t = 0;
  const ctx = {
    THREE, canvas, camera, renderer: { clippingPlanes: [] }, metaSxediasi: [], anaFortosi: [], zitaSxediasi() {},
    ev: { on: () => () => {}, emit: (e, x) => gegonota.push([e, x]) },
    FL: new Map([['1', { feats: [{ bb: BB['1#0'] }, { bb: BB['1#1'] }, { bb: BB['1#2'] }] }]]),
    oratoi: () => ['1'], epilogi: { api: { vres } },
    ploigisi: { estiasi: (o, omala, box) => estiaseis.push(box.clone()) },
    xronos: () => t,
  };
  return { ctx, goneas, estiaseis, gegonota, xronos: v => { t = v; } };
}
const TH = [thema('a', 'Προς έλεγχο', ['G0']), thema('b', 'Ανοιχτό', ['G1']), thema('c', 'Σε εξέλιξη', ['G2'])];

test('3D: ορατότητα από την κοινή κατάσταση· αλλαγή τρόπου / επιλογής = νέες καρφίτσες χωρίς νέο vale', () => {
  const t = neoCtx(), k = karfitses(t.ctx), o = O.neaOratotita();
  assert.equal(k.vale(TH, { oratotita: o }), 0, '«Μόνο επιλεγμένο» χωρίς επιλογή = καμία');
  o.epilexe('c'); assert.deepEqual(k.lista().map(x => x.guid), ['c']);
  o.orise('ola'); assert.deepEqual(k.lista().map(x => x.guid), ['a', 'b', 'c']);
  o.orise('kanena'); assert.deepEqual(k.lista(), []);
  assert.equal(k.vale(TH), 3, 'χωρίς oratotita: όπως πριν (όλες)');
  o.orise('ola'); o.orise('kanena');
  assert.equal(k.lista().length, 3, 'μετά το vale χωρίς oratotita: δεν ακούει πια');
  k.katastrofi();
});

test('3D: ομάδα για καρφίτσες < 28 px, χρώμα της πιο επείγουσας, aria-label, κλικ = εστίαση, ξαναϋπολογισμός με throttle', () => {
  const t = neoCtx(), k = karfitses(t.ctx);
  k.vale(TH, { omades: true, anoixe: () => {} });
  t.ctx.metaSxediasi.forEach(f => f());
  assert.deepEqual(k.omades(), [['a', 'b']]);
  const strosi = t.goneas.paidia[0];
  const omada = strosi.paidia.find(x => x.className === 'v3-karfitsa-omada');
  const kat = s => strosi.paidia.find(x => x.dataset.guid === s);
  assert.equal(omada.getAttribute('aria-label'), '2 θέματα');
  assert.equal(omada.textContent, '2');
  assert.equal(omada.dataset.katastasi, 'Ανοιχτό');
  assert.deepEqual([omada.style.background, omada.style.color], [XROMATA_KATASTASIS['Ανοιχτό'], KEIMENO_KATASTASIS['Ανοιχτό']]);
  assert.deepEqual([kat('a').hidden, kat('b').hidden, kat('c').hidden], [true, true, false], 'τα μέλη κρύβονται, η μονή μένει');
  assert.equal(kat('c').className, 'v3-karfitsa', 'μεμονωμένη: ίδια όπως πριν');
  // κλικ → εστίαση στα στοιχεία της ομάδας
  klik(omada);
  assert.equal(t.estiaseis.length, 1);
  assert.ok(t.estiaseis[0].containsPoint(new THREE.Vector3(...k.lista().find(x => x.guid === 'a').thesi)));
  assert.equal(t.gegonota.at(-1)[0], 'omada-karfitson');
  // ζουμ μέσα: μέσα στο διάστημα του throttle η σύνθεση μένει· μετά χωρίζεται
  t.ctx.camera.zoom = 10; t.ctx.camera.updateProjectionMatrix();
  t.xronos(50); k.provoli();
  assert.deepEqual(k.omades(), [['a', 'b']], 'throttle: ακόμη ίδια');
  t.xronos(500); k.provoli();
  assert.deepEqual(k.omades(), [], 'μετά το διάστημα: χωρίστηκαν (ή βγήκαν από την οθόνη)');
  assert.equal(strosi.paidia.filter(x => x.className === 'v3-karfitsa-omada').length, 0);
  k.katastrofi();
  assert.equal(t.goneas.paidia.length, 0);
});

test('3D: ομάδα στο ίδιο σημείο (το ζουμ δεν τη χωρίζει) = ανοίγει θέμα, όχι εστίαση', () => {
  const t = neoCtx(), k = karfitses(t.ctx), anoixtike = [];
  k.vale([thema('a', 'Κλειστό', ['G0']), thema('b', 'Προς έλεγχο', ['G0'])], { omades: true, katastaseis: KATASTASEIS, anoixeOmada: l => anoixtike.push(l.map(x => x.thema.guid)) });
  k.provoli();
  const omada = t.goneas.paidia[0].paidia.find(x => x.className === 'v3-karfitsa-omada');
  assert.equal(omada.dataset.katastasi, 'Προς έλεγχο');
  klik(omada);
  assert.deepEqual(anoixtike, [['a', 'b']]);
  assert.equal(t.estiaseis.length, 0);
  k.katastrofi();
});

// --- 2D
const P = (guid, katastasi, x, y) => ({ guid, titlos: `Θέμα ${guid}`, katastasi, xroma: XROMATA_KATASTASIS[katastasi], keimeno: KEIMENO_KATASTASIS[katastasi], gramma: 'Α', x, y });

test('2D: karfitsesKatopsis με oratotita· χωρίς αυτήν όπως πριν', () => {
  const th = [{ thema: { guid: 'a', titlos: 'a', katastasi: 'Ανοιχτό' }, katopsi: { x: 1, y: 2, orofos: '1' } }, { thema: { guid: 'b', titlos: 'b', katastasi: 'Ανοιχτό' }, katopsi: { x: 3, y: 2, orofos: '1' } }];
  assert.equal(TK.karfitsesKatopsis(th, '1').length, 2);
  assert.deepEqual(TK.karfitsesKatopsis(th, '1', { oratotita: { tropos: 'epilegmeno', epilegmeno: 'b' } }).map(p => p.guid), ['b']);
  assert.deepEqual(TK.karfitsesKatopsis(th, '1', { oratotita: { tropos: 'kanena' } }), []);
  assert.equal(TK.karfitsesKatopsis(th, '1', { oratotita: { tropos: 'ola' } }).length, 2);
});

test('2D: svgKarfitsonOmades: κύκλος με αριθμό, aria-label, όρια για εστίαση· μεμονωμένες ίδιες με svgKarfitson', () => {
  const k = 0.05;   // 5 cm ανά px: 28 px = 1,4 μ.
  const l = [P('a', 'Προς έλεγχο', 0, 0), P('b', 'Κλειστό', 1, 0), P('c', 'Ανοιχτό', 10, 10)];
  const s = TK.svgKarfitsonOmades(l, k);
  assert.ok(s.includes(TK.svgKarfitson([l[2]], k)), 'η μονή όπως πάντα');
  const m = /<g class="k2-omada" role="button" tabindex="0" aria-label="2 θέματα" data-guids="a b" data-katastasi="Προς έλεγχο" data-oria="([^"]+)" transform="translate\(([^)]+)\)">/.exec(s);
  assert.ok(m, s);
  assert.deepEqual(TK.oriaOmadas(m[1]), { x: 0, y: 0, width: 1, height: 0 });
  assert.equal(m[2], '0.5 0');
  assert.match(s, /<circle r="14" fill="#d4a106"[^>]*\/><text[^>]*fill="#1a1a1a">2<\/text><title>2 θέματα · εστίαση<\/title>/);
  assert.ok(!s.includes('data-simpiptoun'));
  assert.ok(plaisioEstiasis([TK.oriaOmadas(m[1])], 1.5), 'το κουτί δουλεύει με το plaisioEstiasis');
  // πιο μακρινό ζουμ (k μεγαλύτερο): όλα σε μία ομάδα
  assert.match(TK.svgKarfitsonOmades(l, 1), /aria-label="3 θέματα" data-guids="c a b" data-katastasi="Ανοιχτό"/);
  // πολύ κοντινό ζουμ: όλα χωριστά
  assert.ok(!TK.svgKarfitsonOmades(l, 0.001).includes('k2-omada'));
  // ίδιο σημείο
  assert.match(TK.svgKarfitsonOmades([P('a', 'Ανοιχτό', 2, 2), P('b', 'Ανοιχτό', 2, 2)], k), /data-simpiptoun="1"/);
  assert.equal(TK.svgKarfitsonOmades(l, 0), '');
  assert.equal(TK.oriaOmadas('x 1'), null);
});

test('αντίθεση αριθμού / κύκλου ≥ 4,5:1 σε κάθε κατάσταση (WCAG 1.4.3)', () => {
  for (const kat of KATASTASEIS) assert.ok(antithesi(XROMATA_KATASTASIS[kat], KEIMENO_KATASTASIS[kat]) >= 4.5, kat);
});

test('index.js: εξάγει τα νέα (για τη σύνδεση της σελίδας)', () => {
  for (const n of ['oratotitaKarfitson', 'oratotitaKarfitsonUI', 'oratesKarfitses', 'svgKarfitsonOmades', 'oriaOmadas', 'periorismos', 'omadopoiisi']) assert.equal(typeof M[n] === 'function' || typeof M[n] === 'object', true, n);
});
