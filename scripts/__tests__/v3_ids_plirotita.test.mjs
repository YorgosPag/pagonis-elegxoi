// ΣΥΓ-09 (3D) (#405): πληρότητα κατά IDS (ids_plirotita.js) πάνω στον μηχανισμό κανόνων / υπομνήματος του ΣΥΓ-02,
// χωρίς browser. Τα δεδομένα είναι ΣΥΝΘΕΤΙΚΑ, στη μορφή του σχήματος `ids_apotelesma.schema.json` του pagonis-bim.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { KatastasiStoixeion } = await import('../../public/v3/ylika.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const K = await import('../../public/v3/kanones_xromatos.js');
const { ypomnimaUI } = await import('../../public/v3/ypomnima_ui.js');
const I = await import('../../public/v3/ids_plirotita.js');
const M = await import('../../public/v3/index.js');

const GID = c => c.repeat(22);
const APOTELESMA = {
  ekdosi_sxhmatos: 1, protypo: 'buildingSMART IDS 1.0', ergaleio: { onoma: 'ifctester', ekdosi: '0.8.0', adeia: 'LGPL-3.0' },
  pigi_ifc: { arxeio: 'ergo.ifc', sha256: 'a'.repeat(64) }, pigi_ids: { arxeio: 'ERGO.ids', titlos: 'Δοκιμή', ekdosi: '1' },
  synopsi: { katastasi: 'apotyxia', prodiagrafes: 2, stoixeia: 3, stoixeia_me_elleipseis: 1 },
  prodiagrafes: [
    { kodikos: 'S001', onoma: 'Τοίχοι με FireRating', apaitiseis: [{ kodikos: 'S001-A01', perigrafi: 'Pset_WallCommon.FireRating' }] },
    { kodikos: 'S002', onoma: 'Όνομα στοιχείου', apaitiseis: [{ kodikos: 'S002-A01', perigrafi: 'Name' }] },
  ],
  stoixeia: {
    [GID('a')]: { klasi: 'IfcWall', onoma: 'Τ1', katastasi: 'apotyxia', prodiagrafes: ['S001', 'S002'], elleipseis: [
      { prodiagrafi: 'S001', apaitisi: 'S001-A01', aitia: 'The required property set does not exist', aitia_el: 'Λείπει το σύνολο ιδιοτήτων' },
      { prodiagrafi: 'S002', apaitisi: 'S002-A01', aitia: 'Name is empty' },
      { prodiagrafi: 'S002', apaitisi: 'S002-A01', aitia: 'Name is empty' },
    ] },
    [GID('b')]: { klasi: 'IfcSlab', onoma: 'Π1', katastasi: 'epityxia', prodiagrafes: ['S002'], elleipseis: [] },
    '#17': { klasi: 'IfcDoor', katastasi: 'epityxia', prodiagrafes: ['S002'], elleipseis: [] },
    'κακό': { katastasi: 'apotyxia', elleipseis: [] },
    [GID('z')]: { katastasi: 'agnosti', elleipseis: [] },
  },
};

// ─── δεδομένα ──────────────────────────────────────────────────────────────────────────────────────────────────────

test('αποτέλεσμα: έλεγχος σχήματος, άγνωστα κλειδιά / καταστάσεις έξω, σύνοψη', () => {
  for (const x of [null, 'x', {}, { ekdosi_sxhmatos: 2, stoixeia: {} }, { ekdosi_sxhmatos: 1 }, { ekdosi_sxhmatos: 1, stoixeia: [] }]) assert.equal(I.egkyroApotelesmaIds(x), null, JSON.stringify(x));
  const a = I.egkyroApotelesmaIds(APOTELESMA);
  assert.deepEqual([...a.stoixeia.keys()], [GID('a'), GID('b'), '#17']);
  assert.deepEqual(a.synopsi, { katastasi: 'apotyxia', stoixeia: 3, meElleipseis: 1, prodiagrafes: 2 });
  assert.equal(a.prodiagrafes.get('S001').onoma, 'Τοίχοι με FireRating');
  assert.equal(a.stoixeia.get(GID('a')).elleipseis[0].aitia, 'Λείπει το σύνολο ιδιοτήτων', 'aitia_el πρώτα');
  assert.equal(a.stoixeia.get(GID('a')).elleipseis[1].aitia, 'Name is empty', 'αλλιώς aitia');
  const xoris = I.egkyroApotelesmaIds({ ekdosi_sxhmatos: 1, stoixeia: { [GID('c')]: { katastasi: 'apotyxia' } } });
  assert.deepEqual(xoris.synopsi, { katastasi: null, stoixeia: 1, meElleipseis: 1, prodiagrafes: 0 }, 'σύνοψη από τα στοιχεία όταν λείπει');
});

test('κατάσταση στοιχείου: GlobalId ή λίστα (#46), η έλλειψη υπερισχύει, μη ελεγμένο = null', () => {
  const a = I.egkyroApotelesmaIds(APOTELESMA);
  assert.equal(I.katastasiStoixeiou(a, GID('a')), 'apotyxia');
  assert.equal(I.katastasiStoixeiou(a, GID('b')), 'epityxia');
  assert.equal(I.katastasiStoixeiou(a, [GID('b'), GID('a')]), 'apotyxia', 'ένα κομμάτι με έλλειψη = όλο με έλλειψη');
  assert.equal(I.katastasiStoixeiou(a, [GID('q'), GID('b')]), 'epityxia');
  assert.equal(I.katastasiStoixeiou(a, GID('q')), null);
  assert.equal(I.katastasiStoixeiou(a, GID('z')), null, 'άγνωστη κατάσταση ≠ πλήρες');
  assert.equal(I.katastasiStoixeiou(null, GID('a')), null);
});

test('ελλείψεις για την κάρτα: όνομα προδιαγραφής, περιγραφή απαίτησης, χωρίς διπλά', () => {
  const a = I.egkyroApotelesmaIds(APOTELESMA);
  assert.deepEqual(I.elleipseisStoixeiou(a, [GID('a'), GID('a')]), [
    { prodiagrafi: 'S001', onomaProdiagrafis: 'Τοίχοι με FireRating', apaitisi: 'S001-A01', perigrafiApaitisis: 'Pset_WallCommon.FireRating', aitia: 'Λείπει το σύνολο ιδιοτήτων' },
    { prodiagrafi: 'S002', onomaProdiagrafis: 'Όνομα στοιχείου', apaitisi: 'S002-A01', perigrafiApaitisis: 'Name', aitia: 'Name is empty' },
  ]);
  assert.deepEqual(I.elleipseisStoixeiou(a, GID('b')), []);
  assert.deepEqual(I.elleipseisStoixeiou(null, GID('a')), []);
});

test('prosthetes: ομάδα «IDS» με σήμα, ενωμένη με της σελίδας· μη ελεγμένο χωρίς «IDS»· σφάλμα της σελίδας δεν σπάει', () => {
  const a = I.egkyroApotelesmaIds(APOTELESMA);
  const fn = I.prosthetesIds(a, { allo: (f, o) => ({ Ακίνητο: { Κωδικός: `Δ-${o}` } }) });
  assert.deepEqual(fn({ gid: GID('a') }, '1'), { Ακίνητο: { Κωδικός: 'Δ-1' }, IDS: { Κατάσταση: '✕ Με ελλείψεις' } });
  assert.deepEqual(fn({ gid: [GID('b')] }, '2'), { Ακίνητο: { Κωδικός: 'Δ-2' }, IDS: { Κατάσταση: '✓ Πλήρες' } });
  assert.deepEqual(fn({ gid: GID('q') }, '1'), { Ακίνητο: { Κωδικός: 'Δ-1' } });
  const sfalma = console.error; console.error = () => {};
  try { assert.deepEqual(I.prosthetesIds(a, { allo: () => { throw new Error('x'); } })({ gid: GID('a') }), { IDS: { Κατάσταση: '✕ Με ελλείψεις' } }); } finally { console.error = sfalma; }
  assert.equal(I.prosthetesIds(a)({}), null);
});

test('σύνολο IDS: έγκυρο σύνολο του ΣΥΓ-02, Okabe-Ito, σήματα στις ετικέτες, «Λοιπά» γκρι', () => {
  const s = I.synoloIds();
  assert.deepEqual(s, K.egkyroSynolo(s), 'περνά τον έλεγχο του ΣΥΓ-02 όπως είναι');
  assert.equal(s.onoma, I.ONOMA_SYNOLOU_IDS);
  assert.equal(s.ypoloipa, 'gkri');
  assert.deepEqual(s.kanones.map(k => [k.etiketa, k.xroma, k.synthikes[0].idiotita]), [['✕ Με ελλείψεις', '#d55e00', 'IDS.Κατάσταση'], ['✓ Πλήρες', '#009e73', 'IDS.Κατάσταση']]);
  assert.ok(s.kanones.every(k => /^[✕✓] /.test(k.etiketa)), 'WCAG 1.4.1: σήμα, όχι μόνο χρώμα');
});

// ─── στον ελεγκτή του ΣΥΓ-02 ──────────────────────────────────────────────────────────────────────────────────────

const FEATS = [{ ifc: 'IfcWall', gid: GID('a') }, { ifc: 'IfcSlab', gid: GID('b') }, { ifc: 'IfcDoor', gid: GID('c') }, { ifc: 'IfcWall', gid: [GID('b'), GID('a')] }];
function neo() {
  const akroates = new Map();
  const ctx = {
    FL: new Map(), anaFortosi: [], zitaSxediasi() {}, flo: id => `Όροφος ${id}`, oratoi: () => ['0'],
    ev: { emit: (t, d) => (akroates.get(t) || []).forEach(f => f(d)), on: (t, f) => { akroates.set(t, [...(akroates.get(t) || []), f]); return () => akroates.set(t, akroates.get(t).filter(x => x !== f)); } },
  };
  ctx.oratotita = oratotita(ctx);
  const k = K.kanonesXromatos(ctx);
  const r = { id: '0', feats: FEATS, kat: new KatastasiStoixeion(FEATS.length), meshes: [{ visible: true, userData: { ids: FEATS.map((_, i) => i) } }] };
  ctx.FL.set('0', r); ctx.anaFortosi.forEach(f => f(r));
  const epilogis = [];
  const v3 = { kanones: k.api, on: ctx.ev.on, epilogi: { polla: l => epilogis.push(l) } };
  return { v3, xromata: () => FEATS.map((_, i) => r.kat.xroma(i)), epilogis };
}

function eggrafo() {
  const doc = {};
  doc.createElement = tag => {
    const e = new EventTarget();
    Object.assign(e, { tagName: tag.toUpperCase(), style: {}, dataset: {}, attrs: {}, paidia: [], goneas: null, textContent: '', title: '', ownerDocument: doc, disabled: false, hidden: false, value: '', id: '', htmlFor: '', className: '' });
    e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
    e.getAttribute = k => e.attrs[k] ?? null;
    e.append = (...p) => { for (const x of p) { if (x.goneas) x.remove(); x.goneas = e; e.paidia.push(x); } };
    e.replaceChildren = (...p) => { for (const x of [...e.paidia]) x.remove(); e.append(...p); };
    e.remove = () => { if (e.goneas) e.goneas.paidia = e.goneas.paidia.filter(x => x !== e); e.goneas = null; };
    if (tag === 'select') Object.defineProperty(e, 'options', { get: () => e.paidia.flatMap(x => (x.tagName === 'OPTGROUP' ? x.paidia : [x])) });
    return e;
  };
  return doc;
}
const ola = e => [e, ...e.paidia.flatMap(ola)];
// κλάση ανάμεσα στις κλάσεις του στοιχείου (π.χ. «v3-ids-xromatismos k-btn k-btn--pykno», ADR-0017)
const vres = (e, cls) => ola(e).filter(x => String(x.className).split(/\s+/).includes(cls));
const keimeno = e => [e.textContent, ...e.paidia.map(keimeno)].join('');

test('πίνακας IDS: χωρίς δεδομένα = καθαρή ένδειξη, κουμπί ανενεργό, κανένας χρωματισμός', () => {
  const t = neo(), doc = eggrafo(), d = doc.createElement('div');
  const ui = I.idsUI(d, t.v3);
  const [koumpi] = vres(ui.riza, 'v3-ids-xromatismos'), [minyma] = vres(ui.riza, 'v3-ids-minyma');
  assert.equal(minyma.textContent, 'Δεν υπάρχουν δεδομένα IDS');
  assert.equal(minyma.getAttribute('role'), 'status');
  assert.ok(koumpi.disabled);
  assert.equal(koumpi.getAttribute('aria-pressed'), 'false');
  koumpi.dispatchEvent(new Event('click'));
  assert.equal(t.v3.kanones.synolo(), null);
  assert.deepEqual(t.xromata(), [0, 0, 0, 0]);
});

test('πίνακας IDS + υπόμνημα του ΣΥΓ-02: χρώμα στις ελλείψεις, πλήθη, επιλογή, εναλλαγή, πρόσθετα της σελίδας κρατιούνται', () => {
  const t = neo(), doc = eggrafo(), d = doc.createElement('div');
  const yp = ypomnimaUI(d, t.v3);
  const ui = I.idsUI(d, t.v3, { apotelesma: I.egkyroApotelesmaIds(APOTELESMA), allo: () => ({ Ακίνητο: { Κωδικός: 'Δ1' } }) });
  const [koumpi] = vres(ui.riza, 'v3-ids-xromatismos');
  assert.equal(koumpi.tagName, 'BUTTON'); assert.equal(koumpi.type, 'button', 'εγγενές κουμπί: Tab / Enter / Space (WCAG 2.1.1)');
  assert.equal(koumpi.disabled, false);
  assert.match(vres(ui.riza, 'v3-ids-minyma')[0].textContent, /^1 από 3 ελεγμένα στοιχεία με ελλείψεις\./);

  koumpi.dispatchEvent(new Event('click'));
  assert.equal(koumpi.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(t.xromata(), [1, 2, K.THESI_LOIPON, 1], 'ελλείψεις = θέση 1, πλήρη = 2, μη ελεγμένο = γκρι «Λοιπά»· λίστα GlobalId με ένα κομμάτι ελλιπές = ελλείψεις');
  const grammes = t.v3.kanones.ypomnima();
  assert.deepEqual(grammes.map(g => [g.etiketa, g.xroma, g.plithos]), [['✕ Με ελλείψεις', '#d55e00', 2], ['✓ Πλήρες', '#009e73', 1], ['Λοιπά', K.XROMA_LOIPON, 1]]);
  const b = vres(yp.riza, 'v3-ypomnima-kanonas');
  assert.deepEqual(b.map(x => vres(x, 'v3-ypomnima-plithos')[0].textContent), ['2', '1', '1'], 'το υπόμνημα του ΣΥΓ-02 δείχνει τα πλήθη');
  b[0].dispatchEvent(new Event('click'));
  assert.deepEqual(t.epilogis, [[{ orofos: '0', id: 0 }, { orofos: '0', id: 3 }]], 'κλικ στο υπόμνημα = επιλογή των στοιχείων με ελλείψεις');
  assert.equal(t.v3.kanones.etoimo('diamerisma').kanones[0].etiketa, 'Δ1', 'τα δεδομένα της σελίδας («Ακίνητο») μένουν');
  assert.equal(koumpi.getAttribute('aria-pressed'), 'false', 'άλλο σύνολο ⇒ το κουμπί δεν είναι πατημένο');

  koumpi.dispatchEvent(new Event('click')); koumpi.dispatchEvent(new Event('click'));
  assert.equal(t.v3.kanones.synolo(), null, 'δεύτερο πάτημα = καθάρισμα');
  assert.equal(koumpi.getAttribute('aria-pressed'), 'false');

  koumpi.dispatchEvent(new Event('click'));
  ui.vale(null);
  assert.equal(t.v3.kanones.synolo(), null, 'τα δεδομένα φεύγουν ⇒ φεύγει και ο χρωματισμός');
  assert.ok(koumpi.disabled);
  assert.equal(vres(ui.riza, 'v3-ids-minyma')[0].textContent, I.MINYMA_XORIS_IDS);

  ui.katastrofi(); yp.katastrofi();
  assert.equal(d.paidia.length, 0);
});

test('κάρτα: ελλείψεις με σήμα, πλήρες, μη ελεγμένο, χωρίς δεδομένα, καθάρισμα', () => {
  const a = I.egkyroApotelesmaIds(APOTELESMA), doc = eggrafo(), d = doc.createElement('div');
  const k = I.elleipseisUI(d);
  assert.ok(k.riza.hidden);
  assert.equal(k.riza.getAttribute('aria-labelledby'), ola(k.riza).find(x => x.tagName === 'H3').id, 'η ενότητα έχει όνομα (WCAG 1.3.1)');
  const l = k.dixe(a, GID('a'));
  assert.equal(l.length, 2);
  assert.equal(k.riza.hidden, false);
  const t = keimeno(k.riza);
  assert.match(t, /Ελλείψεις IDS \(2\)/);
  assert.match(t, /✕Τοίχοι με FireRating/);
  assert.match(t, /Απαίτηση S001-A01: Pset_WallCommon\.FireRating · Αιτία: Λείπει το σύνολο ιδιοτήτων/);
  assert.match(t, /Αιτία: Name is empty/);
  assert.deepEqual(k.dixe(a, GID('b')), []); assert.match(keimeno(k.riza), /Το στοιχείο πληροί όλες τις απαιτήσεις IDS\./);
  k.dixe(a, GID('q')); assert.match(keimeno(k.riza), /Το στοιχείο δεν ελέγχθηκε με το IDS\./);
  const xl = I.egkyroApotelesmaIds({ ekdosi_sxhmatos: 1, stoixeia: { [GID('c')]: { katastasi: 'apotyxia' } } });
  k.dixe(xl, GID('c')); assert.match(keimeno(k.riza), /ελλείψεις IDS χωρίς λεπτομέρειες/, 'αποτυχία χωρίς λεπτομέρειες ≠ πλήρες');
  assert.equal(k.dixe(null, GID('a')), null); assert.match(keimeno(k.riza), /Δεν υπάρχουν δεδομένα IDS/);
  k.katharise(); assert.ok(k.riza.hidden);
  k.katastrofi(); assert.equal(d.paidia.length, 0);
});

test('στυλ: μόνο tokens της σελίδας (φωτεινό / σκοτεινό θέμα) με εφεδρικά, ορατή εστίαση', () => {
  const doc = eggrafo(), d = doc.createElement('div');
  const ui = I.idsUI(d, { kanones: { prosthetes() {}, synolo: () => null, katharise() {}, vale() {} }, on: () => () => {} });
  const styl = ola(ui.riza).find(x => x.tagName === 'STYLE').textContent;
  for (const m of styl.matchAll(/#[0-9a-f]{3,6}\b/gi)) assert.match(styl.slice(m.index - 30, m.index), /var\(--[a-z]+,$/, `χρώμα εκτός token: ${m[0]}`);
  assert.match(styl, /:focus-visible\{outline:3px solid var\(--focus/);
  assert.match(styl, /aria-pressed="true"/);
});

test('index.js: τα exports του ΣΥΓ-09', () => {
  for (const x of ['egkyroApotelesmaIds', 'katastasiIds', 'elleipseisStoixeiou', 'prosthetesIds', 'synoloIds', 'idsUI', 'elleipseisUI', 'MINYMA_XORIS_IDS']) assert.notEqual(typeof M[x], 'undefined', x);
});
