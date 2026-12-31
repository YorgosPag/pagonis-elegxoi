// 3D-ΟΜΑΔΕΣ-01: σειρά και ομάδες των «Επιπέδων 3D» (taxinomisi_epipedon.js) και το μενού τους (epipeda_ui.js).
// Καθαρή λογική + ψεύτικο DOM (μικρό, μόνο ό,τι χρειάζεται το μενού), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  OMADES, LOIPA, kanoniko, gnostoEpipedo, omadaEpipedou, onomaEpipedou, seiraEpipedon, sygkrisiEpipedon, taxinomise,
  anaforaLoipon, elegxosTaxinomisis, katastasiOmadas, kenaEpipeda, diavaseKleistes, grapseKleistes, KLEIDI_ANOIGMATOS,
  xromaEpipedou, titlosOmadas,
} from '../../public/v3/taxinomisi_epipedon.js';
import { omadesKataskevis } from '../../public/v3/omades_kataskevis.js';
import { epipedaUI, TITLOS_KENOU } from '../../public/v3/epipeda_ui.js';
import { keimenoMetriseon } from '../../public/v3/prothemata_epipedon.js';

// Τα 14 επίπεδα του σημερινού μοντέλου (montelo_3d_index.json → layers), με την αλφαβητική σειρά που έδειχνε η σελίδα.
const MONTELO = ['ΔΑΠΕΔΑ', 'ΔΙΑΚΟΣΜΗΤΙΚΑ', 'ΕΞΩΣΤΕΣ', 'ΕΡΚΕΡ', 'ΘΕΡΜΟΠΡΟΣΟΨΗ', 'ΚΑΓΚΕΛΑ', 'ΚΟΥΦΩΜΑΤΑ', 'ΣΕΝΑΖ_ΠΡΕΚΙΑ',
  'ΣΚΑΛΕΣ', 'ΣΤΕΓΗ', 'ΤΟΙΧΟΠΟΙΙΕΣ', 'ΥΔΡΟΡΡΟΕΣ', 'ΦΕΡΩΝ', 'ΦΩΤΙΣΤΙΚΑ'];

test('το μοντέλο: όλα τα επίπεδα έχουν ομάδα, κανένα στα «Λοιπά»', () => {
  assert.deepEqual(anaforaLoipon(MONTELO), []);
  assert.deepEqual(taxinomise(MONTELO).map(o => [o.titlos, o.epipeda]), [
    ['Α. Φέρων οργανισμός', ['ΦΕΡΩΝ', 'ΣΕΝΑΖ_ΠΡΕΚΙΑ', 'ΣΚΑΛΕΣ']],
    ['Β. Κέλυφος', ['ΤΟΙΧΟΠΟΙΙΕΣ', 'ΘΕΡΜΟΠΡΟΣΟΨΗ', 'ΚΟΥΦΩΜΑΤΑ', 'ΕΞΩΣΤΕΣ', 'ΕΡΚΕΡ', 'ΚΑΓΚΕΛΑ', 'ΣΤΕΓΗ', 'ΥΔΡΟΡΡΟΕΣ']],
    ['Γ. Εσωτερικά', ['ΔΑΠΕΔΑ', 'ΔΙΑΚΟΣΜΗΤΙΚΑ']],
    ['Δ. Η/Μ', ['ΦΩΤΙΣΤΙΚΑ']],
  ]);
});

test('η σειρά της απόφασης: ομάδες Α → Ε και σειρά κατασκευής μέσα σε κάθε ομάδα', () => {
  assert.deepEqual(OMADES.map(o => o.gramma), ['Α', 'Β', 'Γ', 'Δ', 'Ε', 'ΣΤ', 'Ζ', 'Η', 'Θ', 'Ι', 'Χ']);
  assert.deepEqual(OMADES[0].epipeda, ['ΘΕΜΕΛΙΩΣΗ', 'ΥΠΟΣΤΥΛΩΜΑΤΑ', 'ΤΟΙΧΙΑ', 'ΔΟΚΟΙ', 'ΠΛΑΚΕΣ', 'ΦΕΡΩΝ', 'ΣΕΝΑΖ_ΠΡΕΚΙΑ', 'ΣΚΑΛΕΣ']);
  assert.deepEqual(OMADES[1].epipeda, ['ΤΟΙΧΟΠΟΙΙΕΣ', 'ΘΕΡΜΟΠΡΟΣΟΨΗ', 'ΚΟΥΦΩΜΑΤΑ', 'ΕΞΩΣΤΕΣ', 'ΕΡΚΕΡ', 'ΚΑΓΚΕΛΑ', 'ΣΤΕΓΗ', 'ΥΔΡΟΡΡΟΕΣ']);
  assert.deepEqual(OMADES[2].epipeda, ['ΔΑΠΕΔΑ', 'ΕΙΔΗ_ΥΓΙΕΙΝΗΣ', 'ΣΥΣΚΕΥΕΣ', 'ΕΠΙΠΛΑ', 'ΔΙΑΚΟΣΜΗΤΙΚΑ']);
  assert.deepEqual(['ΣΥΣΚΕΥΕΣ', 'ΕΠΙΠΛΑ', 'ΕΙΔΗ_ΥΓΙΕΙΝΗΣ'].map(ly => [omadaEpipedou(ly), onomaEpipedou(ly)]),
    [['C', 'Συσκευές'], ['C', 'Έπιπλα'], ['C', 'Είδη υγιεινής']]);
  assert.deepEqual(OMADES[3].epipeda, ['ΦΩΤΙΣΤΙΚΑ']);
  assert.deepEqual(OMADES[4].epipeda, ['ΕΔΑΦΟΣ_ΦΥΣΙΚΟ', 'ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΦΥΣΙΚΟΥ', 'ΕΔΑΦΟΣ_ΔΙΑΜΟΡΦΩΜΕΝΟ', 'ΕΔΑΦΟΣ_ΙΣΟΥΨΕΙΣ_ΔΙΑΜΟΡΦΩΜΕΝΟΥ', 'ΠΕΖΟΔΡΟΜΟΙ']);
  const ola = OMADES.flatMap(o => o.epipeda);
  assert.equal(new Set(ola).size, ola.length, 'κανένα επίπεδο σε δύο ομάδες');
  assert.deepEqual(seiraEpipedon([...ola].reverse()), ola);
});

test('κανονικοποίηση: τόνοι, πεζά, κενά, παύλες, συνώνυμα, «γονέας/παιδί»', () => {
  assert.equal(kanoniko(' Σενάζ - πρέκια '), 'ΣΕΝΑΖ_ΠΡΕΚΙΑ');
  assert.equal(kanoniko('Έρκερ'), 'ΕΡΚΕΡ');
  assert.equal(gnostoEpipedo('Θερμοπρόσοψη'), 'ΘΕΡΜΟΠΡΟΣΟΨΗ');
  assert.equal(gnostoEpipedo('ΚΟΛΩΝΕΣ'), 'ΥΠΟΣΤΥΛΩΜΑΤΑ');
  assert.equal(gnostoEpipedo('ΦΕΡΩΝ/ΚΟΛΩΝΕΣ'), 'ΥΠΟΣΤΥΛΩΜΑΤΑ', 'το πιο ειδικό κομμάτι νικά');
  assert.equal(gnostoEpipedo('ΦΕΡΩΝ/ΑΓΝΩΣΤΟ'), 'ΦΕΡΩΝ', 'αλλιώς ο γονέας');
  assert.equal(gnostoEpipedo('ΜΑΡΜΑΡΑ'), null);
  assert.equal(onomaEpipedou('ΣΕΝΑΖ_ΠΡΕΚΙΑ'), 'Σενάζ / πρέκια');
  assert.equal(onomaEpipedou('ΦΕΡΩΝ/ΚΟΛΩΝΕΣ'), 'ΦΕΡΩΝ/ΚΟΛΩΝΕΣ', 'σύνθετο όνομα: όπως το γράφει το μοντέλο');
  assert.equal(onomaEpipedou('ΜΑΡΜΑΡΑ'), 'ΜΑΡΜΑΡΑ');
});

test('άγνωστο όνομα: κλάση IFC μόνο αν όλα τα στοιχεία λένε την ίδια ομάδα· αλλιώς «Λοιπά» (τελευταία)', () => {
  assert.equal(omadaEpipedou('ΚΟΛΟΝΑΚΙΑ', ['IfcColumn', 'IfcBeam']), 'A');
  assert.equal(omadaEpipedou('ΛΑΜΠΕΣ', new Set(['IfcLightFixture'])), 'D');
  assert.equal(omadaEpipedou('ΜΙΚΤΟ', ['IfcColumn', 'IfcWindow']), 'L');
  assert.equal(omadaEpipedou('ΑΓΝΩΣΤΟ', ['IfcBuildingElementProxy']), 'L');
  assert.equal(omadaEpipedou('ΑΓΝΩΣΤΟ'), 'L');
  assert.equal(omadaEpipedou('ΚΟΥΦΩΜΑΤΑ', ['IfcColumn']), 'B', 'το όνομα νικά την κλάση');
  const ifc = new Map([['ΛΑΜΠΕΣ', new Set(['IfcLamp'])]]);
  const t = taxinomise(['ΜΑΡΜΑΡΑ', 'ΛΑΜΠΕΣ', 'ΦΩΤΙΣΤΙΚΑ', 'ΑΛΛΟ', 'ΦΕΡΩΝ'], ifc);
  assert.deepEqual(t.map(o => [o.id, o.epipeda]), [['A', ['ΦΕΡΩΝ']], ['D', ['ΦΩΤΙΣΤΙΚΑ', 'ΛΑΜΠΕΣ']], ['L', ['ΑΛΛΟ', 'ΜΑΡΜΑΡΑ']]]);
  assert.equal(titlosOmadas(LOIPA), 'Λοιπά');
  assert.deepEqual(['ΜΑΡΜΑΡΑ', 'ΦΕΡΩΝ', 'ΛΑΜΠΕΣ'].sort(sygkrisiEpipedon({ ΛΑΜΠΕΣ: ['IfcLamp'] })), ['ΦΕΡΩΝ', 'ΛΑΜΠΕΣ', 'ΜΑΡΜΑΡΑ']);
});

test('ο έλεγχος αναφέρει τα «Λοιπά» στην κονσόλα· σιωπή όταν όλα έχουν ομάδα', () => {
  const minimata = [], log = { warn: m => minimata.push(m) };
  assert.deepEqual(elegxosTaxinomisis([...MONTELO, 'ΝΕΟ_ΕΠΙΠΕΔΟ', '', null, 'ΦΕΡΩΝ'], null, log), ['ΝΕΟ_ΕΠΙΠΕΔΟ']);
  assert.equal(minimata.length, 1);
  assert.match(minimata[0], /ΝΕΟ_ΕΠΙΠΕΔΟ/);
  assert.deepEqual(elegxosTaxinomisis(MONTELO, null, log), []);
  assert.equal(minimata.length, 1);
});

test('τρι-κατάσταση ομάδας: μετρούν τα μη κενά· όλα κενά → όλα', () => {
  const k = (...x) => x;
  assert.equal(katastasiOmadas([k('a', 'true'), k('b', 'true')]), 'true');
  assert.equal(katastasiOmadas([k('a', 'false'), k('b', 'false')]), 'false');
  assert.equal(katastasiOmadas([k('a', 'true'), k('b', 'false')]), 'mixed');
  assert.equal(katastasiOmadas([k('a', 'mixed'), k('b', 'true')]), 'mixed');
  assert.equal(katastasiOmadas([k('a', 'true'), k('b', 'false')], new Set(['b'])), 'true', 'το κενό b δεν μετρά');
  assert.equal(katastasiOmadas([k('a', 'false'), k('b', 'false')], new Set(['a', 'b'])), 'false');
  assert.equal(katastasiOmadas([]), null);
  assert.equal(katastasiOmadas([k('a', null)]), null);
});

test('κενά επίπεδα: χωρίς στοιχείο στους ορατούς ορόφους· χωρίς φορτωμένο όροφο → κανένα', () => {
  const o1 = [{ ly: 'ΦΕΡΩΝ' }, { ly: 'ΔΑΠΕΔΑ' }], o2 = [{ ly: 'ΣΤΕΓΗ' }];
  assert.deepEqual([...kenaEpipeda(['ΦΕΡΩΝ', 'ΔΑΠΕΔΑ', 'ΣΤΕΓΗ', 'ΕΡΚΕΡ'], [o1])], ['ΣΤΕΓΗ', 'ΕΡΚΕΡ']);
  assert.deepEqual([...kenaEpipeda(['ΦΕΡΩΝ', 'ΣΤΕΓΗ'], [o1, o2])], []);
  assert.deepEqual([...kenaEpipeda(['ΦΕΡΩΝ'], [])], []);
  assert.deepEqual([...kenaEpipeda(['ΦΕΡΩΝ'], [[]])], [], 'όροφος χωρίς στοιχεία ακόμη = δεν ξέρουμε');
});

test('αποθήκη ανοίγματος: γράφει / διαβάζει, ανέχεται χαλασμένη τιμή και αποθήκη που πετά', () => {
  const m = new Map(), ap = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v) };
  assert.deepEqual([...diavaseKleistes(ap)], []);
  grapseKleistes(ap, new Set(['C', 'A']));
  assert.equal(m.get(KLEIDI_ANOIGMATOS), '["A","C"]');
  assert.deepEqual([...diavaseKleistes(ap)], ['A', 'C']);
  m.set(KLEIDI_ANOIGMATOS, '{χαλασμένο');
  assert.deepEqual([...diavaseKleistes(ap)], []);
  m.set(KLEIDI_ANOIGMATOS, '{"a":1}');
  assert.deepEqual([...diavaseKleistes(ap)], []);
  const kaki = { getItem() { throw new Error('κλειστή'); }, setItem() { throw new Error('γεμάτη'); } };
  assert.deepEqual([...diavaseKleistes(kaki)], []);
  assert.doesNotThrow(() => grapseKleistes(kaki, new Set(['A'])));
  assert.deepEqual([...diavaseKleistes(null)], []);
});

test('χρώμα: του μοντέλου, αλλιώς γκρι', () => {
  assert.equal(xromaEpipedou('ΦΕΡΩΝ', { ΦΕΡΩΝ: '#c83c3c' }), '#c83c3c');
  assert.equal(xromaEpipedou('ΑΛΛΟ', { ΦΕΡΩΝ: '#c83c3c' }), '#999999');
  assert.equal(xromaEpipedou('ΑΛΛΟ'), '#999999');
});

// ---------- ψεύτικο DOM: μόνο ό,τι χρησιμοποιεί το epipeda_ui.js ----------
const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
const camel = s => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
class Kombos {
  constructor(doc, tag) {
    this.ownerDocument = doc; this.tagName = tag.toUpperCase(); this.children = []; this.parentNode = null; this.attrs = new Map();
    this.keimeno = ''; this.hidden = false; this.disabled = false; this.style = {}; this.akroates = [];
    const self = this;
    this.dataset = new Proxy({}, {
      get: (_, k) => self.attrs.get('data-' + kebab(String(k))),
      set: (_, k, v) => { self.attrs.set('data-' + kebab(String(k)), String(v)); return true; },
    });
    this.classList = {
      contains: c => self.klaseis().includes(c),
      toggle: (c, nai) => { const s = new Set(self.klaseis()); if (nai ?? !s.has(c)) s.add(c); else s.delete(c); self.className = [...s].join(' '); },
    };
  }
  klaseis() { return (this.attrs.get('class') || '').split(/\s+/).filter(Boolean); }
  get className() { return this.attrs.get('class') || ''; }
  set className(v) { this.attrs.set('class', v); }
  get id() { return this.attrs.get('id') || ''; }
  set id(v) { this.attrs.set('id', v); }
  get title() { return this.attrs.get('title') || ''; }
  set title(v) { this.attrs.set('title', v); }
  set type(v) { this.attrs.set('type', v); }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  append(...ks) { for (const k of ks) { k.parentNode = this; this.children.push(k); } }
  get textContent() { return this.keimeno + this.children.map(c => c.textContent).join(''); }
  set textContent(v) { this.children = []; this.keimeno = String(v); }
  *apogonoi() { for (const c of this.children) { yield c; yield* c.apogonoi(); } }
  tairiazei(sel) {
    const m = sel.match(/^([a-z]*)(?:#([\w-]+))?((?:\.[\w-]+)*)((?:\[[\w-]+(?:="[^"]*")?\])*)$/u);
    if (!m) throw new Error('επιλογέας: ' + sel);
    if (m[1] && this.tagName !== m[1].toUpperCase()) return false;
    if (m[2] && this.id !== m[2]) return false;
    for (const c of m[3].split('.').filter(Boolean)) if (!this.klaseis().includes(c)) return false;
    for (const [, k, v] of m[4].matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/gu)) {
      if (!this.attrs.has(k) || (v != null && this.attrs.get(k) !== v)) return false;
    }
    return true;
  }
  querySelectorAll(sel) { return [...this.apogonoi()].filter(k => k instanceof Kombos && k.tairiazei(sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  closest(sel) { for (let k = this; k; k = k.parentNode) if (k.tairiazei?.(sel)) return k; return null; }
  contains(k) { for (; k; k = k.parentNode) if (k === this) return true; return false; }
  addEventListener(t, f) { this.akroates.push([t, f]); }
  removeEventListener(t, f) { this.akroates = this.akroates.filter(([a, b]) => a !== t || b !== f); }
}
class KeimenoK { constructor(t) { this.t = t; this.children = []; } get textContent() { return this.t; } *apogonoi() {} }
function neoDoc() {
  const doc = { createElement: t => new Kombos(doc, t), createTextNode: t => new KeimenoK(t) };
  doc.head = new Kombos(doc, 'head');
  return doc;
}
const klik = (doxeio, b, alt = false) => doxeio.akroates.filter(([t]) => t === 'click').forEach(([, f]) => f({ target: b, altKey: alt }));

/** Ψεύτικο v3 με την ίδια λογική κατάστασης ανά επίπεδο που δίνει το oratotita.js ({ly}: true / false). */
function v3Me(orofoi) {
  const krymmena = new Set(), akr = new Map(), klhseis = [];
  const emit = t => (akr.get(t) || []).forEach(f => f());
  const v3 = {
    euretirio: { layers: { ΦΕΡΩΝ: '#c83c3c' } },
    epipedaPouXrisimopoiountai: () => seiraEpipedon(MONTELO),
    oratoiOrofoi: () => Object.keys(orofoi),
    stoixeia: id => orofoi[id] || [],
    epipedo(ly, orato) { klhseis.push([ly, orato]); if (orato) krymmena.delete(ly); else krymmena.add(ly); emit('oratotita'); },
    oratotita: { komvos: ({ ly }) => String(!krymmena.has(ly)) },
    on: (t, f) => { if (!akr.has(t)) akr.set(t, []); akr.get(t).push(f); },
    off: (t, f) => akr.set(t, (akr.get(t) || []).filter(x => x !== f)),
  };
  return { v3, krymmena, klhseis, emit };
}
const ORATOS = { 1: MONTELO.filter(l => l !== 'ΕΡΚΕΡ' && l !== 'ΦΩΤΙΣΤΙΚΑ').map(ly => ({ ly })) };

function stise(apothiki = null, orofoi = ORATOS) {
  const doc = neoDoc(), doxeio = new Kombos(doc, 'div'); doxeio.id = 'v3layers';
  const t = v3Me(orofoi), log = { warn() {} };
  const ui = epipedaUI(doxeio, t.v3, { apothiki, log });
  const ck = id => doxeio.querySelector(`[data-omada-ck="${id}"]`);
  const ly = l => doxeio.querySelector(`button[data-l3="${l}"]`);
  return { doc, doxeio, ui, ck, ly, ...t };
}

test('μενού: ομάδες με τη σειρά, επίπεδα με ελληνικό όνομα, χρώμα, ύφος μία φορά', () => {
  const { doc, doxeio, ly } = stise();
  assert.deepEqual(doxeio.querySelectorAll('.v3-ep-omada').map(o => o.dataset.omada), ['A', 'B', 'C', 'D']);
  assert.deepEqual(doxeio.querySelectorAll('button[data-l3]').map(b => b.dataset.l3), seiraEpipedon(MONTELO));
  assert.match(ly('ΣΕΝΑΖ_ΠΡΕΚΙΑ').textContent, /Σενάζ \/ πρέκια/);
  assert.equal(ly('ΦΕΡΩΝ').querySelector('.sw').style.background, '#c83c3c');
  assert.equal(ly('ΣΤΕΓΗ').querySelector('.sw').style.background, '#999999');
  assert.equal(doc.head.querySelectorAll('style').length, 1);
  assert.match(doc.head.children[0].textContent, /#v3layers /);
  assert.match(doxeio.children[0].textContent, /Επίπεδα 3D/);
});

test('κλικ στο επίπεδο → v3.epipedo· τετραγωνάκι ομάδας: ναι → μερικώς → όχι', () => {
  const { doxeio, ck, ly, klhseis } = stise();
  assert.equal(ck('A').getAttribute('aria-checked'), 'true');
  klik(doxeio, ly('ΣΚΑΛΕΣ'));
  assert.deepEqual(klhseis.at(-1), ['ΣΚΑΛΕΣ', false]);
  assert.equal(ly('ΣΚΑΛΕΣ').getAttribute('aria-pressed'), 'false');
  assert.equal(ck('A').getAttribute('aria-checked'), 'mixed');
  klik(doxeio, ck('A'));   // μερικώς → όλα ορατά
  assert.equal(ck('A').getAttribute('aria-checked'), 'true');
  klik(doxeio, ck('A'));   // ναι → όλα κρυφά
  assert.equal(ck('A').getAttribute('aria-checked'), 'false');
  assert.deepEqual(klhseis.slice(-3), [['ΦΕΡΩΝ', false], ['ΣΕΝΑΖ_ΠΡΕΚΙΑ', false], ['ΣΚΑΛΕΣ', false]]);
  assert.equal(ck('B').getAttribute('aria-checked'), 'true', 'οι άλλες ομάδες δεν άλλαξαν');
});

test('Όλα / Κανένα / Μόνο (ομάδα, επίπεδο, Alt + κλικ): μία κατάσταση, του v3', () => {
  const { doxeio, ck, krymmena, ly } = stise();
  klik(doxeio, doxeio.querySelector('[data-ep="kanena"]'));
  assert.equal(krymmena.size, MONTELO.length);
  assert.ok(['A', 'B', 'C', 'D'].every(id => ck(id).getAttribute('aria-checked') === 'false'));
  klik(doxeio, doxeio.querySelector('[data-ep="ola"]'));
  assert.equal(krymmena.size, 0);
  klik(doxeio, doxeio.querySelector('[data-mono-omada="C"]'));
  assert.deepEqual(MONTELO.filter(l => !krymmena.has(l)).sort(), ['ΔΑΠΕΔΑ', 'ΔΙΑΚΟΣΜΗΤΙΚΑ']);
  assert.equal(ck('C').getAttribute('aria-checked'), 'true');
  klik(doxeio, doxeio.querySelector('[data-mono-l3="ΣΤΕΓΗ"]'));
  assert.deepEqual(MONTELO.filter(l => !krymmena.has(l)), ['ΣΤΕΓΗ']);
  assert.equal(ck('B').getAttribute('aria-checked'), 'mixed');
  klik(doxeio, ly('ΦΕΡΩΝ'), true);
  assert.deepEqual(MONTELO.filter(l => !krymmena.has(l)), ['ΦΕΡΩΝ']);
  klik(doxeio, ck('C'), true);
  assert.deepEqual(MONTELO.filter(l => !krymmena.has(l)), ['ΔΑΠΕΔΑ', 'ΔΙΑΚΟΣΜΗΤΙΚΑ']);
  klik(doxeio, ck('D'), true);   // η Δ είναι κενή εδώ: ανενεργή, το κλικ δεν αλλάζει τίποτα
  assert.deepEqual(MONTELO.filter(l => !krymmena.has(l)), ['ΔΑΠΕΔΑ', 'ΔΙΑΚΟΣΜΗΤΙΚΑ']);
});

test('πολλές αλλαγές μαζί → μία ανανέωση· η κατάσταση ξαναδιαβάζεται και από αλλαγές έξω (δέντρο)', () => {
  const t = stise();
  let n = 0; const komvos = t.v3.oratotita.komvos; t.v3.oratotita.komvos = k => { n++; return komvos(k); };
  klik(t.doxeio, t.doxeio.querySelector('[data-ep="kanena"]'));
  assert.equal(n, MONTELO.length, 'μία ανανέωση για 14 αλλαγές');
  t.krymmena.clear(); t.emit('oratotita');
  assert.equal(t.ck('A').getAttribute('aria-checked'), 'true');
});

test('κενά επίπεδα: γκρίζα, ανενεργά, «Κενό σε αυτόν τον όροφο», η ρύθμιση μένει', () => {
  const { doxeio, ck, ly, krymmena, emit } = stise();
  for (const l of ['ΕΡΚΕΡ', 'ΦΩΤΙΣΤΙΚΑ']) {
    assert.ok(ly(l).classList.contains('keno'));
    assert.equal(ly(l).disabled, true);
    assert.equal(ly(l).title, TITLOS_KENOU);
    assert.equal(doxeio.querySelector(`[data-mono-l3="${l}"]`).disabled, true);
  }
  assert.equal(ly('ΦΕΡΩΝ').disabled, false);
  assert.equal(ly('ΦΕΡΩΝ').title, 'ΦΕΡΩΝ');
  assert.equal(ck('D').disabled, true, 'ομάδα μόνο με κενά: ανενεργή');
  klik(doxeio, ly('ΕΡΚΕΡ'));
  assert.equal(krymmena.has('ΕΡΚΕΡ'), false, 'ανενεργό: το κλικ δεν κάνει τίποτα');
  klik(doxeio, ck('B'));   // κρύβει όλη την ομάδα, μαζί και το κενό ΕΡΚΕΡ (ρύθμιση για όταν ξαναγεμίσει)
  assert.ok(krymmena.has('ΕΡΚΕΡ'));
  assert.equal(ck('B').getAttribute('aria-checked'), 'false');
  klik(doxeio, ck('B'));
  krymmena.add('ΕΡΚΕΡ'); emit('oratotita');
  assert.equal(ck('B').getAttribute('aria-checked'), 'true', 'το κρυφό αλλά κενό ΕΡΚΕΡ δεν κάνει την ομάδα «μερικώς»');
  assert.equal(ly('ΕΡΚΕΡ').getAttribute('aria-pressed'), 'false', 'η ρύθμιση του κενού μένει και φαίνεται');
});

test('κενά: ακολουθούν τους ορατούς ορόφους (γεγονός orofoi)', () => {
  const orofoi = { 1: [{ ly: 'ΦΕΡΩΝ' }] };
  const { ly, emit } = stise(null, orofoi);
  assert.equal(ly('ΣΤΕΓΗ').disabled, true);
  orofoi[2] = [{ ly: 'ΣΤΕΓΗ' }]; emit('orofoi');
  assert.equal(ly('ΣΤΕΓΗ').disabled, false);
  assert.ok(!ly('ΣΤΕΓΗ').classList.contains('keno'));
});

test('άνοιγμα / κλείσιμο ομάδας: βέλος, aria-expanded, θυμάται στην αποθήκη', () => {
  const m = new Map(), ap = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  const a = stise(ap);
  const velos = id => a.doxeio.querySelector(`[data-omada="${id}"]`).querySelector('.v3-ep-velos');
  const lista = id => a.doxeio.querySelector(`[data-omada="${id}"]`).querySelector('.v3-ep-lista');
  assert.equal(velos('B').getAttribute('aria-expanded'), 'true');
  assert.equal(velos('B').getAttribute('aria-controls'), lista('B').id);
  klik(a.doxeio, velos('B'));
  assert.equal(velos('B').getAttribute('aria-expanded'), 'false');
  assert.equal(lista('B').hidden, true);
  assert.equal(m.get(KLEIDI_ANOIGMATOS), '["B"]');
  const b = stise(ap);   // νέα φόρτωση της σελίδας
  assert.equal(b.doxeio.querySelector('[data-omada="B"]').querySelector('.v3-ep-lista').hidden, true);
  assert.equal(b.doxeio.querySelector('[data-omada="A"]').querySelector('.v3-ep-lista').hidden, false);
  klik(b.doxeio, b.doxeio.querySelector('[data-omada="B"]').querySelector('.v3-ep-velos'));
  assert.equal(m.get(KLEIDI_ANOIGMATOS), '[]');
});

test('νέο επίπεδο χωρίς ομάδα: «Λοιπά» στο τέλος και αναφορά στην κονσόλα', () => {
  const doc = neoDoc(), doxeio = new Kombos(doc, 'div'); doxeio.id = 'x';
  const t = v3Me(ORATOS); t.v3.epipedaPouXrisimopoiountai = () => seiraEpipedon([...MONTELO, 'ΠΙΣΙΝΑ']);
  const minimata = [];
  epipedaUI(doxeio, t.v3, { apothiki: null, log: { warn: m => minimata.push(m) } });
  assert.deepEqual(doxeio.querySelectorAll('.v3-ep-omada').map(o => o.dataset.omada), ['A', 'B', 'C', 'D', 'L']);
  assert.match(doxeio.querySelector('[data-omada-ck="L"]').textContent, /Λοιπά \(1\)/);
  assert.equal(minimata.length, 1);
  assert.match(minimata[0], /ΠΙΣΙΝΑ/);
});

test('katastrofi: δεν ακούει άλλο', () => {
  const { doxeio, ui, v3, ck, krymmena, emit } = stise();
  ui.katastrofi();
  assert.equal(doxeio.akroates.length, 0);
  krymmena.add('ΦΕΡΩΝ'); emit('oratotita');
  assert.equal(ck('A').getAttribute('aria-checked'), 'true', 'καμία ανανέωση μετά την καταστροφή');
  assert.ok(v3);
});

// ---------- ΟΜΑΔ-03: ομάδες από πρόθεμα ----------
const PROTH = ['ΗΜ_ΟΜΒΡΙΑ', 'ΣΤΡΩΣΗ_ΣΚΥΡΑ_Β', 'ΣΤΡΩΣΗ_ΣΚΥΡΑ_ΑΓΓΛΙΚΗ_ΑΥΛΗ', 'ΕΠΙΧΩΣΗ_ΔΙΑΜΟΡΦΩΣΗ', 'ΣΤΡΩΣΗ_ΚΑΘΑΡΙΟΤΗΤΑ_Α', 'ΣΤΡΩΣΗ_ΣΚΥΡΑ_Α', 'ΕΚΣΚΑΦΗ_ΥΠΟΓΕΙΟ_Α',
  'ΕΚΣΚΑΦΗ_ΔΙΚΤΥΩΝ_ΟΜΒΡΙΑ', 'ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ', 'ΗΜ_ΙΣΧΥΡΑ_ΝΕΟ_ΕΙΔΟΣ', 'ΗΜ_ΙΣΧΥΡΑ_ΦΩΤΙΣΤΙΚΑ', 'ΗΜ_ΥΔΡΕΥΣΗ_ΖΕΣΤΟ', 'ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ', 'ΦΩΤΙΣΤΙΚΑ',
  'ΣΤΑΘΜΕΥΣΗ_ΘΕΣΕΙΣ', 'ΠΕΡΙΦΡΑΞΗ', 'ΠΕΡΙΦΡΑΞΗ_ΠΥΛΕΣ'];

test('πρόθεμα → ομάδα, υποομάδα, σειρά· άγνωστο είδος μπαίνει χωρίς αλλαγή κώδικα', () => {
  assert.deepEqual(anaforaLoipon(PROTH), []);
  assert.deepEqual(taxinomise(PROTH).map(o => [o.titlos, o.epipeda]), [
    ['Δ. Η/Μ', ['ΦΩΤΙΣΤΙΚΑ', 'ΗΜ_ΥΔΡΕΥΣΗ_ΚΡΥΟ', 'ΗΜ_ΥΔΡΕΥΣΗ_ΖΕΣΤΟ', 'ΗΜ_ΟΜΒΡΙΑ', 'ΗΜ_ΙΣΧΥΡΑ_ΦΩΤΙΣΤΙΚΑ', 'ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ', 'ΗΜ_ΙΣΧΥΡΑ_ΝΕΟ_ΕΙΔΟΣ']],
    ['ΣΤ. Εκσκαφές', ['ΕΠΙΧΩΣΗ_ΔΙΑΜΟΡΦΩΣΗ', 'ΕΚΣΚΑΦΗ_ΥΠΟΓΕΙΟ_Α', 'ΣΤΡΩΣΗ_ΣΚΥΡΑ_Α', 'ΣΤΡΩΣΗ_ΚΑΘΑΡΙΟΤΗΤΑ_Α', 'ΣΤΡΩΣΗ_ΣΚΥΡΑ_Β', 'ΣΤΡΩΣΗ_ΣΚΥΡΑ_ΑΓΓΛΙΚΗ_ΑΥΛΗ', 'ΕΚΣΚΑΦΗ_ΔΙΚΤΥΩΝ_ΟΜΒΡΙΑ']],
    ['Ζ. Στάθμευση', ['ΣΤΑΘΜΕΥΣΗ_ΘΕΣΕΙΣ']],
    ['Η. Περίφραξη', ['ΠΕΡΙΦΡΑΞΗ', 'ΠΕΡΙΦΡΑΞΗ_ΠΥΛΕΣ']],
  ]);
  assert.deepEqual(['ΣΤΡΩΣΗ_ΚΑΘΑΡΙΟΤΗΤΑ_Α', 'ΗΜ_ΙΣΧΥΡΑ_ΠΡΙΖΕΣ', 'ΗΜ_ΟΜΒΡΙΑ', 'ΗΜ_ΙΣΧΥΡΑ_ΝΕΟ_ΕΙΔΟΣ'].map(onomaEpipedou),
    ['Μπετό καθαριότητας · Κτίριο Α', 'Ισχυρά ρεύματα: Πρίζες', 'Όμβρια', 'Ισχυρά ρεύματα: Νεο ειδος']);
  assert.equal(omadaEpipedou('ΗΜ_ΝΕΑ_ΕΙΔΙΚΟΤΗΤΑ'), 'D');
});

test('ΟΜΑΔ-04: μήκος και πλήθος στα δίκτυα· ό,τι λείπει ή δεν είναι σωστός αριθμός δεν γράφεται· οι παλιές μετρήσεις ίδιες', () => {
  const k = keimenoMetriseon;
  assert.deepEqual([k({ mikos_m: 12.5 }), k({ plithos: 8 }), k({ mikos_m: 1030.456, plithos: 1200 })], ['12,50 μ.', '8 τεμ.', '1.030,46 μ. · 1.200 τεμ.']);
  assert.equal(k({ ogkos_m3: 12.5, emvadon_m2: 30, vathos_m: 0.1 }), '12,50 μ³ · 30,00 μ² · βάθος 0,10 μ.');
  assert.equal(k({ plithos: 0 }), '0 τεμ.');
  for (const x of ['8', null, NaN, Infinity, undefined, {}]) assert.equal(k({ mikos_m: x, plithos: x }), '', String(x));
  assert.equal(k({ mikos_m: 3, plithos: 8.5 }), '3,00 μ.', 'μισό τεμάχιο δεν υπάρχει: λάθος του ευρετηρίου, όχι στρογγύλεμα');
  assert.equal(k(undefined), '');
});

test('μενού: υποομάδα με τρι-κατάσταση, μετρήσεις μόνο όπου τις δίνει το ευρετήριο, επίπεδο σε αναμονή όχι κενό', () => {
  const doc = neoDoc(), doxeio = new Kombos(doc, 'div'); doxeio.id = 'y';
  const t = v3Me({ 1: PROTH.filter(l => !l.startsWith('ΗΜ_')).map(ly => ({ ly })) }); t.v3.epipedaPouXrisimopoiountai = () => seiraEpipedon(PROTH);
  t.v3.seAnamoni = l => l.startsWith('ΗΜ_ΙΣΧΥΡΑ_');
  t.v3.euretirio.metriseis_epipedon = { ΣΤΡΩΣΗ_ΣΚΥΡΑ_Α: { ogkos_m3: 12.5, emvadon_m2: 1030, vathos_m: 0.2 }, ΣΤΡΩΣΗ_ΣΚΥΡΑ_Β: { ogkos_m3: 'λάθος' } };
  epipedaUI(doxeio, t.v3, { apothiki: null, log: { warn() {} } });
  const ypo = o => doxeio.querySelector(`[data-ypo="${o}"]`), ly = l => doxeio.querySelector(`button[data-l3="${l}"]`), a = ypo('Κτίριο Α');
  assert.deepEqual(doxeio.querySelectorAll('button[data-ypo]').map(b => b.dataset.ypo), ['Ύδρευση', 'Όμβρια', 'Ισχυρά ρεύματα', 'Κτίριο Α', 'Κτίριο Β', 'Αγγλική αυλή', 'Χαντάκια δικτύων']);
  assert.deepEqual([ypo('Ισχυρά ρεύματα').disabled, ypo('Ύδρευση').disabled], [false, true]);
  assert.equal(ly('ΣΤΡΩΣΗ_ΣΚΥΡΑ_Α').querySelector('.v3-ep-metr').textContent, '12,50 μ³ · 1.030,00 μ² · βάθος 0,20 μ.');
  assert.equal(ly('ΣΤΡΩΣΗ_ΣΚΥΡΑ_Β').querySelector('.v3-ep-metr'), null);
  klik(doxeio, ly('ΣΤΡΩΣΗ_ΣΚΥΡΑ_Α')); assert.equal(a.getAttribute('aria-checked'), 'mixed');
  klik(doxeio, a); assert.equal(a.getAttribute('aria-checked'), 'true');
  klik(doxeio, a);
  assert.deepEqual([...t.krymmena].sort(), ['ΕΚΣΚΑΦΗ_ΥΠΟΓΕΙΟ_Α', 'ΣΤΡΩΣΗ_ΚΑΘΑΡΙΟΤΗΤΑ_Α', 'ΣΤΡΩΣΗ_ΣΚΥΡΑ_Α'], 'μόνο το κτίριο Α');
});

test('ομαδοποίηση της σελίδας (r.omades): μία γραμμή αλλάζει τα επίπεδα και των δύο κτιρίων, καμία ποσότητα ακόμη', () => {
  const epipeda = ['ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_Α', 'ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_Β', 'ΚΑΛΟΥΠΙ_ΚΥΡΙΑ_ΞΥΛΑ_Α', 'ΦΕΡΩΝ'], doc = neoDoc(), doxeio = new Kombos(doc, 'div'); doxeio.id = 'epipeda-lista';
  const { v3, krymmena, klhseis } = v3Me({ 1: epipeda.map(ly => ({ ly, ifc: 'IfcMember' })) });
  v3.euretirio.metriseis_epipedon = { ΚΑΛΟΥΠΙ_ΚΥΡΙΑ_ΞΥΛΑ_Α: { ogkos_m3: 3 } };
  const ui = epipedaUI(doxeio, v3, { epipeda, omades: omadesKataskevis, titlos: null, xroma: () => '#123456' });
  const pl = doxeio.querySelector('button[data-l3="ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ"]'), katastasi = b => b.getAttribute('aria-pressed');
  assert.deepEqual(doxeio.querySelectorAll('button[data-l3]').map(b => b.dataset.l3), ['ΚΑΛΟΥΠΙ_ΚΥΡΙΑ_ΞΥΛΑ', 'ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ', 'A']);
  assert.deepEqual(doxeio.querySelectorAll('[data-posotita]').map(x => x.textContent), ['', '', '']);
  assert.ok(!/μ³/.test(doxeio.textContent));
  klik(doxeio, pl);
  assert.deepEqual([[...krymmena], katastasi(pl)], [['ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_Α', 'ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_Β'], 'false']);
  v3.epipedo('ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ_Α', true);
  assert.equal(katastasi(pl), 'mixed');
  klik(doxeio, doxeio.querySelector('[data-mono-l3="ΚΑΛΟΥΠΙ_ΠΛΑΚΑΖ"]'));
  assert.deepEqual([...krymmena].sort(), ['ΚΑΛΟΥΠΙ_ΚΥΡΙΑ_ΞΥΛΑ_Α', 'ΦΕΡΩΝ']);
  klik(doxeio, doxeio.querySelector('[data-omada-ck="A"]'));
  assert.deepEqual(klhseis.at(-1), ['ΦΕΡΩΝ', true]);
  ui.mazi(() => v3.epipedo('ΦΕΡΩΝ', false));
  assert.equal(katastasi(doxeio.querySelector('button[data-l3="A"]')), 'false');
});
