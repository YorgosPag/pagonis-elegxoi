// 3D-ΟΜΑΔΕΣ-02 (#386): ο «Φέρων οργανισμός» ως ένας γονέας με παιδιά κατά κλάση IFC· σκάλες χωριστά· μετανάστευση αποθήκης.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  paidiStoixeiou, stoixeiaAnaPaidi, paidiaMeStoixeia, katastasiGoneas, metanastefsiKleistes, KLEIDI_ENIMEROSIS,
} from '../../public/v3/foreas_organismos.js';
import { omadaEpipedou, seiraEpipedon, diavaseKleistes, KLEIDI_ANOIGMATOS } from '../../public/v3/taxinomisi_epipedon.js';
import { epipedaUI } from '../../public/v3/epipeda_ui.js';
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


const omada = (d, id) => d.querySelectorAll(".v3-ep-omada").find(o => o.dataset.omada === id);
const LEVELS = ['ΦΕΡΩΝ', 'ΣΕΝΑΖ_ΠΡΕΚΙΑ', 'ΣΚΑΛΕΣ', 'ΤΟΙΧΟΠΟΙΙΕΣ', 'ΔΑΠΕΔΑ'];
// Στοιχεία του ορόφου 1 (η θέση στον πίνακα = id στοιχείου, όπως στο oratotita.js)
const FEATS = [
  { ifc: 'IfcColumn', ly: 'ΦΕΡΩΝ' }, { ifc: 'IfcColumn', ly: 'ΦΕΡΩΝ' },
  { ifc: 'IfcBeam', ly: 'ΦΕΡΩΝ' }, { ifc: 'IfcBeam', ly: 'ΣΕΝΑΖ_ΠΡΕΚΙΑ' }, { ifc: 'IfcMember', ly: 'ΣΕΝΑΖ_ΠΡΕΚΙΑ' },
  { ifc: 'IfcSlab', ly: 'ΦΕΡΩΝ' }, { ifc: 'IfcFooting', ly: 'ΦΕΡΩΝ' },
  { ifc: 'IfcWall', ly: 'ΦΕΡΩΝ', fero: true }, { ifc: 'IfcWall', ly: 'ΦΕΡΩΝ' }, { ifc: 'IfcWall', ly: 'ΦΕΡΩΝ', fero: false },
  { ifc: 'IfcStair', ly: 'ΣΚΑΛΕΣ' }, { ifc: 'IfcStairFlight', ly: 'ΣΚΑΛΕΣ' },
  { ifc: 'IfcWall', ly: 'ΤΟΙΧΟΠΟΙΙΕΣ', fero: true },   // φέρων τοίχος σε επίπεδο εκτός Α: μένει στο επίπεδό του
  { ifc: 'IfcSlab', ly: 'ΔΑΠΕΔΑ' },
  { ifc: 'IfcDoor', ly: 'ΦΕΡΩΝ' },
];
const eiNaiA = ly => omadaEpipedou(ly) === 'A';

test('ταξινόμηση από τα δεδομένα: κλάση IFC, LoadBearing, επίπεδο σενάζ· λείπει πληροφορία → κανόνας', () => {
  const p = f => paidiStoixeiou(f, f.ly);
  assert.equal(p({ ifc: 'IfcColumn', ly: 'ΦΕΡΩΝ' }), 'ypostylomata');
  assert.equal(p({ ifc: 'IfcBeam', ly: 'ΦΕΡΩΝ' }), 'dokoi');
  assert.equal(p({ ifc: 'IfcBeam', ly: 'ΣΕΝΑΖ_ΠΡΕΚΙΑ' }), 'senaz');
  assert.equal(p({ ifc: 'IfcMember', ly: 'ΣΕΝΑΖ_ΠΡΕΚΙΑ' }), 'senaz');
  assert.equal(p({ ifc: 'IfcMember', ly: 'ΦΕΡΩΝ' }), 'loipos');
  assert.equal(p({ ifc: 'IfcSlab', ly: 'ΦΕΡΩΝ' }), 'plakes');
  assert.equal(p({ ifc: 'IfcFooting', ly: 'ΦΕΡΩΝ' }), 'themelia');
  assert.equal(p({ ifc: 'IfcPile', ly: 'ΦΕΡΩΝ' }), 'themelia');
  assert.equal(p({ ifc: 'IfcWallStandardCase', ly: 'ΦΕΡΩΝ', fero: true }), 'toixomata');
  assert.equal(p({ ifc: 'IfcWall', ly: 'ΦΕΡΩΝ' }), 'toixomata', 'LoadBearing απών: μέσα στην Α μετρά φέρων');
  assert.equal(p({ ifc: 'IfcWall', ly: 'ΦΕΡΩΝ', fero: false }), null, 'ρητό LoadBearing=false: δεν είναι φέρον');
  for (const k of ['IfcStair', 'IfcStairFlight', 'IfcRamp', 'IfcRampFlight']) assert.equal(p({ ifc: k, ly: 'ΣΚΑΛΕΣ' }), 'skales');
  assert.equal(p({ ifc: 'IfcDoor', ly: 'ΦΕΡΩΝ' }), 'loipos');
  assert.equal(p({ ly: 'ΦΕΡΩΝ' }), 'loipos');
});

test('στοιχεία ανά παιδί: μόνο όσα ανήκουν σε επίπεδο της Α· σκάλες χωριστά· στοιχειακή διεύθυνση {orofos, id}', () => {
  const ana = stoixeiaAnaPaidi([['1', FEATS]], eiNaiA);
  assert.equal(ana.exeiIfc, true);
  const n = id => ana.paidia.get(id).length;
  assert.deepEqual(['themelia', 'ypostylomata', 'dokoi', 'plakes', 'toixomata', 'senaz', 'loipos'].map(n), [1, 2, 1, 1, 2, 2, 1]);
  assert.equal(ana.skales.length, 2);
  assert.deepEqual(ana.paidia.get('ypostylomata'), [{ orofos: '1', id: 0 }, { orofos: '1', id: 1 }]);
  assert.deepEqual(paidiaMeStoixeia(ana).map(p => p.titlos), ['Θεμελιώσεις', 'Υποστυλώματα', 'Δοκοί', 'Πλάκες', 'Τοιχώματα', 'Σενάζ και πρέκια', 'Λοιπός φέρων']);
  assert.equal(stoixeiaAnaPaidi([['1', [{ ly: 'ΦΕΡΩΝ' }]]], eiNaiA).exeiIfc, false, 'χωρίς κλάση IFC → παλιό μενού');
});

test('τρι-κατάσταση γονέα', () => {
  assert.equal(katastasiGoneas(['true', 'true']), 'true');
  assert.equal(katastasiGoneas(['false', 'false']), 'false');
  assert.equal(katastasiGoneas(['true', 'false']), 'mixed');
  assert.equal(katastasiGoneas(['true', 'mixed']), 'mixed');
  assert.equal(katastasiGoneas([]), null);
});

test('μετανάστευση: κλειστή Α → κλειστές και οι Σκάλες (μία φορά)· ανοιχτή Α → τίποτα· σημαία στην αποθήκη', () => {
  const ap = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
  const a1 = ap();
  const r1 = metanastefsiKleistes(new Set(['A', 'C']), a1);
  assert.deepEqual([...r1.kleistes].sort(), ['A', 'C', 'S']); assert.equal(r1.allakse, true);
  assert.equal(a1.getItem(KLEIDI_ENIMEROSIS), '1');
  const r2 = metanastefsiKleistes(new Set(['A']), a1);   // ο χρήστης άνοιξε μετά τις Σκάλες: δεν ξανακλείνουν
  assert.deepEqual([...r2.kleistes], ['A']); assert.equal(r2.allakse, false);
  assert.deepEqual([...metanastefsiKleistes(new Set(['B']), ap()).kleistes], ['B']);
  assert.deepEqual([...metanastefsiKleistes(new Set(['A']), null).kleistes].sort(), ['A', 'S'], 'χωρίς αποθήκη: μόνο για τη συνεδρία');
});

/** Ψεύτικο v3 με στοιχειακή ορατότητα (κρυφά = σύνολο 'orofos:id'), όπως το oratotita.js. */
function v3Stoixeia(feats = FEATS) {
  const kryfa = new Set(), akr = new Map(), klhseis = [];
  const emit = t => (akr.get(t) || []).forEach(f => f());
  const pairnei = k => (Array.isArray(k) ? k : [k]).flatMap(x => feats.map((f, id) => ({ orofos: '1', id })).filter(y => x.id == null || x.id === y.id));
  const v3 = {
    euretirio: { layers: {} },
    epipedaPouXrisimopoiountai: () => seiraEpipedon(LEVELS),
    oratoiOrofoi: () => ['1'],
    stoixeia: () => feats,
    epipedo(ly, orato) { feats.forEach((f, id) => { if (f.ly === ly) (orato ? kryfa.delete(`1:${id}`) : kryfa.add(`1:${id}`)); }); emit('oratotita'); },
    oratotita: {
      komvos(k) {
        if (k.ly != null) { const l = feats.map((f, id) => [f, id]).filter(([f]) => f.ly === k.ly); const n = l.filter(([, id]) => kryfa.has(`1:${id}`)).length; return n === 0 ? 'true' : n === l.length ? 'false' : 'mixed'; }
        const l = pairnei(k); if (!l.length) return null;
        const n = l.filter(x => kryfa.has(`${x.orofos}:${x.id}`)).length;
        return n === 0 ? 'true' : n === l.length ? 'false' : 'mixed';
      },
      vale(k, orato) { klhseis.push(['vale', k.length, orato]); for (const x of pairnei(k)) (orato ? kryfa.delete(`${x.orofos}:${x.id}`) : kryfa.add(`${x.orofos}:${x.id}`)); emit('oratotita'); },
      monoAuto(k) { klhseis.push(['mono', k.length]); feats.forEach((f, id) => kryfa.add(`1:${id}`)); for (const x of k) kryfa.delete(`${x.orofos}:${x.id}`); emit('oratotita'); },
    },
    on: (t, f) => { if (!akr.has(t)) akr.set(t, []); akr.get(t).push(f); },
    off: (t, f) => akr.set(t, (akr.get(t) || []).filter(x => x !== f)),
  };
  return { v3, kryfa, klhseis };
}
function stise(apothiki = null) {
  const doc = neoDoc(), doxeio = new Kombos(doc, 'div'); doxeio.id = 'v3layers';
  const t = v3Stoixeia();
  const ui = epipedaUI(doxeio, t.v3, { apothiki, log: { warn() {} } });
  return { doxeio, ui, ck: id => doxeio.querySelector(`[data-omada-ck="${id}"]`), fk: id => doxeio.querySelector(`button[data-fk="${id}"]`), ...t };
}

test('μενού: ένας γονέας «Φέρων οργανισμός» με παιδιά κατά κλάση· οι Σκάλες χωριστή ομάδα· τα άλλα επίπεδα όπως πριν', () => {
  const { doxeio, ck, fk } = stise();
  assert.deepEqual(doxeio.querySelectorAll('.v3-ep-omada').map(o => o.dataset.omada), ['A', 'S', 'B', 'C']);
  assert.deepEqual(omada(doxeio, 'A').querySelectorAll('button[data-fk]').map(b => b.dataset.fk),
    ['themelia', 'ypostylomata', 'dokoi', 'plakes', 'toixomata', 'senaz', 'loipos']);
  assert.equal(omada(doxeio, 'A').querySelectorAll('button[data-l3]').length, 0, 'τα επίπεδα της Α δεν εμφανίζονται πια');
  assert.deepEqual(omada(doxeio, 'S').querySelectorAll('button[data-fk]').map(b => b.dataset.fk), ['skales']);
  assert.match(ck('A').textContent, /Φέρων οργανισμός \(7\)/);
  assert.match(fk('ypostylomata').textContent, /Υποστυλώματα/);
  assert.deepEqual(doxeio.querySelectorAll('button[data-l3]').map(b => b.dataset.l3), ['ΤΟΙΧΟΠΟΙΙΕΣ', 'ΔΑΠΕΔΑ']);
  assert.equal(ck('A').getAttribute('aria-checked'), 'true');
  assert.equal(ck('A').getAttribute('role'), 'checkbox');
});

test('κλικ στο παιδί: μόνο τα στοιχεία της κλάσης· γονέας: ναι → μερικώς → όχι· οι σκάλες δεν επηρεάζουν τον γονέα', () => {
  const { doxeio, ck, fk, kryfa, klhseis } = stise();
  klik(doxeio, fk('ypostylomata'));
  assert.deepEqual([...kryfa].sort(), ['1:0', '1:1']);
  assert.equal(fk('ypostylomata').getAttribute('aria-pressed'), 'false');
  assert.equal(ck('A').getAttribute('aria-checked'), 'mixed');
  assert.equal(ck('S').getAttribute('aria-checked'), 'true');
  klik(doxeio, ck('A'));   // μερικώς → όλα ορατά
  assert.equal(ck('A').getAttribute('aria-checked'), 'true'); assert.equal(kryfa.size, 0);
  klik(doxeio, ck('A'));   // ναι → όλα κρυφά, χωρίς τις σκάλες (ids 10, 11) και τα στοιχεία εκτός Α
  assert.equal(ck('A').getAttribute('aria-checked'), 'false');
  assert.ok(!kryfa.has('1:10') && !kryfa.has('1:11') && !kryfa.has('1:12'));
  assert.equal(ck('S').getAttribute('aria-checked'), 'true');
  klik(doxeio, fk('skales'));
  assert.equal(ck('S').getAttribute('aria-checked'), 'false'); assert.ok(kryfa.has('1:10') && kryfa.has('1:11'));
  assert.equal(klhseis.at(-1)[0], 'vale');
});

test('«Μόνο» και Alt + κλικ στο παιδί / γονέα → monoAuto με τα σωστά στοιχεία', () => {
  const { doxeio, ck, fk, kryfa, klhseis } = stise();
  klik(doxeio, doxeio.querySelector('[data-mono-fk="skales"]'));
  assert.deepEqual(klhseis.at(-1), ['mono', 2]);
  assert.equal(kryfa.size, FEATS.length - 2);
  klik(doxeio, fk('senaz'), true);
  assert.deepEqual(klhseis.at(-1), ['mono', 2]);
  klik(doxeio, ck('A'), true);
  assert.deepEqual(klhseis.at(-1), ['mono', 10], 'όλα τα φέροντα: χωρίς σκάλες, χωρίς LoadBearing=false, χωρίς στοιχεία εκτός Α');
  klik(doxeio, doxeio.querySelector('[data-mono-omada="S"]'));
  assert.deepEqual(klhseis.at(-1), ['mono', 2]);
});

test('αποθήκη: παλιά κλειστή Α → κλειστές Α και Σκάλες, μία φορά', () => {
  const m = new Map(); const ap = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  ap.setItem(KLEIDI_ANOIGMATOS, JSON.stringify(['A']));
  const { doxeio } = stise(ap);
  assert.equal(omada(doxeio, 'A').querySelector('button.v3-ep-velos').getAttribute('aria-expanded'), 'false');
  assert.equal(omada(doxeio, 'S').querySelector('button.v3-ep-velos').getAttribute('aria-expanded'), 'false');
  assert.deepEqual([...diavaseKleistes(ap)].sort(), ['A', 'S']);
});

// #386 διόρθωση: η υπογραφή του μενού από τις διευθύνσεις των στοιχείων, όχι από το πλήθος τους
test('αλλαγή ορόφου με ίδιο πλήθος στοιχείων: τα κουμπιά του φέροντος και των σκαλών δείχνουν τις νέες διευθύνσεις', () => {
  const OR = {
    1: [{ ifc: 'IfcColumn', ly: 'ΦΕΡΩΝ' }, { ifc: 'IfcColumn', ly: 'ΦΕΡΩΝ' }, { ifc: 'IfcStair', ly: 'ΣΚΑΛΕΣ' }, { ifc: 'IfcWall', ly: 'ΤΟΙΧΟΠΟΙΙΕΣ' }],
    2: [{ ifc: 'IfcWall', ly: 'ΤΟΙΧΟΠΟΙΙΕΣ' }, { ifc: 'IfcStair', ly: 'ΣΚΑΛΕΣ' }, { ifc: 'IfcColumn', ly: 'ΦΕΡΩΝ' }, { ifc: 'IfcColumn', ly: 'ΦΕΡΩΝ' }],
  };
  let oratoi = ['1'];
  const kryfa = new Set(), akr = new Map(), emit = t => (akr.get(t) || []).forEach(f => f());
  const tri = (n, kr) => (!n ? null : kr === 0 ? 'true' : kr === n ? 'false' : 'mixed');
  const v3 = {
    euretirio: { layers: {} },
    epipedaPouXrisimopoiountai: () => seiraEpipedon(['ΦΕΡΩΝ', 'ΣΚΑΛΕΣ', 'ΤΟΙΧΟΠΟΙΙΕΣ']),
    oratoiOrofoi: () => [...oratoi],
    stoixeia: o => OR[o] || [],
    epipedo() {},
    oratotita: {
      komvos(k) {
        const l = Array.isArray(k) ? k : oratoi.flatMap(o => OR[o].map((f, id) => ({ orofos: o, id, f }))).filter(x => x.f.ly === k.ly);
        return tri(l.length, l.filter(x => kryfa.has(`${x.orofos}:${x.id}`)).length);
      },
      vale(k, orato) { for (const x of k) (orato ? kryfa.delete(`${x.orofos}:${x.id}`) : kryfa.add(`${x.orofos}:${x.id}`)); emit('oratotita'); },
      monoAuto() {},
    },
    on: (t, f) => { if (!akr.has(t)) akr.set(t, []); akr.get(t).push(f); },
  };
  const doxeio = new Kombos(neoDoc(), 'div'); doxeio.id = 'v3layers';
  epipedaUI(doxeio, v3, { log: { warn() {} } });
  const fk = id => doxeio.querySelector(`button[data-fk="${id}"]`);
  oratoi = ['2']; emit('orofoi');   // ίδιο πλήθος (2 υποστυλώματα, 1 σκάλα), άλλες θέσεις
  klik(doxeio, fk('ypostylomata'));
  assert.deepEqual([...kryfa].sort(), ['2:2', '2:3'], 'τα υποστυλώματα του ορόφου 2, όχι οι θέσεις 0/1 του ορόφου 1');
  klik(doxeio, fk('skales'));
  assert.ok(kryfa.has('2:1') && !kryfa.has('1:2'), 'η σκάλα του ορόφου 2');
  assert.equal(fk('ypostylomata').getAttribute('aria-pressed'), 'false');
});
