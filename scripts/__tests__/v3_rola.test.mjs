// ΚΟΥΦ-3D-01: γενικός διακόπτης «Ρολά» (IfcShadingDevice) στα επίπεδα του v3. Συνθετικά δεδομένα, ψεύτικο DOM και v3.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  einaiRolo, stoixeiaRolon, diavaseRola, grapseRola, rolaGiaApokrypsi, KLEIDI_ROLON,
} from '../../public/v3/rola.js';
import { seiraEpipedon } from '../../public/v3/taxinomisi_epipedon.js';
import { epipedaUI } from '../../public/v3/epipeda_ui.js';
import { readFileSync } from 'node:fs';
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

const apothikiMnimis = () => { const m = new Map(); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
// Στοιχεία όπως στα GLB των ορόφων: χωρίς `ifc`, η κλάση στη διαδρομή `p`.
const ROLO = (o, n) => ({ p: `ΟΡΟΦΟΣ_${o}/IfcShadingDevice/${n}`, ly: 'ΚΟΥΦΩΜΑΤΑ' });
const OROFOI = {
  1: [ROLO(1, 'ΟΔΗΓΟΣ_2'), { p: 'ΟΡΟΦΟΣ_1/IfcWindow/ΠΑΡΑΘΥΡΟ_1', ly: 'ΚΟΥΦΩΜΑΤΑ' }, ROLO(1, 'ΡΟΛΟ_1'), { p: 'ΟΡΟΦΟΣ_1/IfcWall/Τ1', ly: 'ΤΟΙΧΟΠΟΙΙΕΣ' }],
  2: [{ p: 'ΟΡΟΦΟΣ_2/IfcWall/Τ1', ly: 'ΤΟΙΧΟΠΟΙΙΕΣ' }, ROLO(2, 'ΟΔΗΓΟΣ_1'), ROLO(2, 'ΚΟΥΤΙ_1')],   // ίδιο πλήθος, άλλα id
  3: [{ p: 'ΟΡΟΦΟΣ_3/IfcWall/Τ1', ly: 'ΤΟΙΧΟΠΟΙΙΕΣ' }],
};

test('κλάση από τα δεδομένα: `p` ή `ifc`, και υποτύπος· όχι από όνομα ή επίπεδο', () => {
  assert.equal(einaiRolo(ROLO(1, 'Χ')), true);
  assert.equal(einaiRolo({ ifc: 'IfcShadingDevice' }), true);
  assert.equal(einaiRolo({ ifc: ['IfcBuildingElementProxy', 'IfcShadingDevice.SHUTTER'] }), true);
  assert.equal(einaiRolo({ p: 'ΟΡΟΦΟΣ_1/IfcShadingDevice.AWNING/Χ' }), true);
  assert.equal(einaiRolo({ p: 'ΟΡΟΦΟΣ_1/IfcWindow/ΡΟΛΟ_ΠΑΡΑΘΥΡΟΥ', ly: 'ΚΟΥΦΩΜΑΤΑ' }), false, 'όνομα «ΡΟΛΟ» δεν αρκεί: καμία ευρετική');
  assert.equal(einaiRolo({ p: 'ΟΡΟΦΟΣ_1/IfcShadingDeviceType/Χ' }), false);
  assert.equal(einaiRolo({ ly: 'ΚΟΥΦΩΜΑΤΑ' }), false);
  assert.equal(einaiRolo(null), false);
});

test('στοιχεία ρολών ανά όροφο: {orofos, id} με id = θέση στον πίνακα', () => {
  assert.deepEqual(stoixeiaRolon([['1', OROFOI[1]], ['3', OROFOI[3]], ['2', OROFOI[2]]]),
    [{ orofos: '1', id: 0 }, { orofos: '1', id: 2 }, { orofos: '2', id: 1 }, { orofos: '2', id: 2 }]);
  assert.deepEqual(stoixeiaRolon([]), []);
  assert.deepEqual(stoixeiaRolon(null), []);
  assert.deepEqual(stoixeiaRolon([['1', null]]), []);
});

test('αποθήκη: προεπιλογή ορατά· θυμάται· χαλασμένη ή χωρίς αποθήκη → ορατά', () => {
  const a = apothikiMnimis();
  assert.equal(diavaseRola(a), true);
  grapseRola(a, false); assert.equal(a.m.get(KLEIDI_ROLON), '0'); assert.equal(diavaseRola(a), false);
  grapseRola(a, true); assert.equal(diavaseRola(a), true);
  a.m.set(KLEIDI_ROLON, 'σκουπίδια'); assert.equal(diavaseRola(a), true);
  assert.equal(diavaseRola(null), true);
  const kaki = { getItem() { throw new Error('απαγορεύεται'); }, setItem() { throw new Error('απαγορεύεται'); } };
  assert.equal(diavaseRola(kaki), true); assert.doesNotThrow(() => grapseRola(kaki, false));
});

test('τι κρύβεται: μόνο με κλειστό διακόπτη και μόνο όσα φαίνονται', () => {
  const lis = [{ orofos: '1', id: 0 }, { orofos: '1', id: 2 }];
  const komvos = k => (k[0].id === 0 ? 'false' : 'true');
  assert.deepEqual(rolaGiaApokrypsi(lis, false, komvos), [{ orofos: '1', id: 2 }]);
  assert.deepEqual(rolaGiaApokrypsi(lis, true, komvos), []);
  assert.deepEqual(rolaGiaApokrypsi([], false, komvos), []);
});

test('export από το κοινό index του v3 (χωρίς import: το index φέρνει το three.js)', () => {
  const k = readFileSync(new URL('../../public/v3/index.js', import.meta.url), 'utf8');
  assert.match(k, /^export \* as rola from '\.\/rola\.js';$/m);
});

/** Ψεύτικο v3: όροφοι που αλλάζουν, στοιχειακή ορατότητα ('orofos:id'), επίπεδα πάνω στα ίδια στοιχεία (όπως το oratotita.js). */
function v3Rolon(oratoi = ['1']) {
  const kryfa = new Set(), akr = new Map(), klhseis = [];
  const emit = t => (akr.get(t) || []).forEach(f => f());
  const ola = () => oratoi.flatMap(o => OROFOI[o].map((f, id) => ({ o, id, f })));
  const tri = (n, kr) => (!n ? null : kr === 0 ? 'true' : kr === n ? 'false' : 'mixed');
  const v3 = {
    euretirio: { layers: {} },
    epipedaPouXrisimopoiountai: () => seiraEpipedon(['ΚΟΥΦΩΜΑΤΑ', 'ΤΟΙΧΟΠΟΙΙΕΣ']),
    oratoiOrofoi: () => [...oratoi],
    stoixeia: o => OROFOI[o] || [],
    epipedo(ly, orato) { for (const x of ola()) if (x.f.ly === ly) (orato ? kryfa.delete(`${x.o}:${x.id}`) : kryfa.add(`${x.o}:${x.id}`)); emit('oratotita'); },
    oratotita: {
      komvos(k) {
        if (!Array.isArray(k)) { const l = ola().filter(x => x.f.ly === k.ly); return tri(l.length, l.filter(x => kryfa.has(`${x.o}:${x.id}`)).length); }
        return tri(k.length, k.filter(x => kryfa.has(`${x.orofos}:${x.id}`)).length);
      },
      vale(k, orato) {
        assert.ok(Array.isArray(k) && k.every(x => Object.keys(x).sort().join() === 'id,orofos'), 'στοιχειακή διεύθυνση {orofos, id}');
        klhseis.push(['vale', k.length, orato]);
        for (const x of k) (orato ? kryfa.delete(`${x.orofos}:${x.id}`) : kryfa.add(`${x.orofos}:${x.id}`));
        emit('oratotita');
      },
      monoAuto() {},
    },
    on: (t, f) => { if (!akr.has(t)) akr.set(t, []); akr.get(t).push(f); },
    off: (t, f) => akr.set(t, (akr.get(t) || []).filter(x => x !== f)),
    allakseOrofous(n) { oratoi = n; emit('orofoi'); },
  };
  return { v3, kryfa, klhseis };
}
function stise({ apothiki = null, oratoi } = {}) {
  const doc = neoDoc(), doxeio = new Kombos(doc, 'div'); doxeio.id = 'v3layers';
  const t = v3Rolon(oratoi);
  const ui = epipedaUI(doxeio, t.v3, { apothiki, log: { warn() {} } });
  return { doxeio, ui, rb: () => doxeio.querySelector('button[data-rola]'), ...t };
}

test('μενού: διακόπτης «Ρολά (n)» κάτω από «Όλα / Κανένα», ανοιχτός από προεπιλογή, μόνο όταν υπάρχουν ρολά', () => {
  const { doxeio, rb, kryfa, ui } = stise();
  assert.ok(rb());
  assert.match(rb().textContent, /Ρολά \(2\)/);
  assert.equal(rb().getAttribute('role'), 'switch');
  assert.equal(rb().getAttribute('aria-checked'), 'true');
  assert.equal(kryfa.size, 0, 'προεπιλογή: τίποτα κρυφό');
  const paidia = doxeio.children.map(c => c.className);
  assert.ok(paidia.indexOf('v3-ep-rola') === paidia.indexOf('v3-ep-ola') + 1);
  assert.deepEqual(ui.rola(), { orata: true, plithos: 2 });
  assert.equal(stise({ oratoi: ['3'] }).rb(), null, 'όροφος χωρίς ρολά: κανένας διακόπτης');
});

test('κλικ: κρύβει όλα τα ρολά, όχι τα παράθυρα του ίδιου επιπέδου· ξανά κλικ: ξαναφαίνονται· θυμάται', () => {
  const ap = apothikiMnimis();
  const { doxeio, rb, kryfa } = stise({ apothiki: ap });
  klik(doxeio, rb());
  assert.deepEqual([...kryfa].sort(), ['1:0', '1:2']);
  assert.equal(rb().getAttribute('aria-checked'), 'false');
  assert.equal(ap.m.get(KLEIDI_ROLON), '0');
  assert.equal(doxeio.querySelector('button[data-l3="ΚΟΥΦΩΜΑΤΑ"]').getAttribute('aria-pressed'), 'true', 'το επίπεδο είναι ορατό· τα ρολά τα κρύβει ο διακόπτης');
  klik(doxeio, rb());
  assert.equal(kryfa.size, 0); assert.equal(rb().getAttribute('aria-checked'), 'true'); assert.equal(ap.m.get(KLEIDI_ROLON), '1');
});

test('κλειστός διακόπτης: το «Όλα» τον ανοίγει, το θυμάται και δείχνει τα ρολά', () => {
  const ap = apothikiMnimis(), { doxeio, rb, kryfa } = stise({ apothiki: ap });
  klik(doxeio, rb());
  assert.equal(kryfa.size, 2);
  klik(doxeio, doxeio.querySelector('button[data-ep="ola"]'));
  assert.equal(kryfa.size, 0);
  assert.deepEqual([rb().getAttribute('aria-checked'), ap.m.get(KLEIDI_ROLON)], ['true', '1']);
});

test('κλειστός διακόπτης: το επίπεδο ΚΟΥΦΩΜΑΤΑ και νέος όροφος δεν ξαναδείχνουν ρολά', () => {
  const { doxeio, rb, kryfa, v3 } = stise();
  klik(doxeio, rb());
  v3.epipedo('ΚΟΥΦΩΜΑΤΑ', true);
  assert.deepEqual([...kryfa].sort(), ['1:0', '1:2']);
  v3.allakseOrofous(['2']);   // ίδιο πλήθος ρολών (2), άλλα στοιχεία: πρέπει να κρυφτούν αυτά
  assert.ok(kryfa.has('2:1') && kryfa.has('2:2') && !kryfa.has('2:0'));
  assert.equal(rb().getAttribute('aria-checked'), 'false');
  v3.allakseOrofous(['1', '2']);
  assert.match(rb().textContent, /Ρολά \(4\)/);
  klik(doxeio, rb());
  assert.equal(kryfa.size, 0);
});

test('η κατάσταση από την αποθήκη ισχύει από την εκκίνηση', () => {
  const ap = apothikiMnimis(); grapseRola(ap, false);
  const { rb, kryfa } = stise({ apothiki: ap });
  assert.equal(rb().getAttribute('aria-checked'), 'false');
  assert.deepEqual([...kryfa].sort(), ['1:0', '1:2']);
});

test('άνοιγμα δεν δείχνει ρολά μέσα σε επίπεδο κρυμμένο ολόκληρο· «Κανένα» δεν πειράζει τον διακόπτη', () => {
  const { doxeio, rb, kryfa, v3 } = stise();
  klik(doxeio, rb());
  v3.epipedo('ΚΟΥΦΩΜΑΤΑ', false);
  klik(doxeio, rb());
  assert.equal(rb().getAttribute('aria-checked'), 'true');
  assert.ok(kryfa.has('1:0') && kryfa.has('1:1') && kryfa.has('1:2'), 'το επίπεδο αποφασίζει');
  klik(doxeio, doxeio.querySelector('button[data-ep="kanena"]'));
  assert.equal(rb().getAttribute('aria-checked'), 'true');
});

test('καταστροφή: ο διακόπτης δεν επιβάλλει πια τίποτα', () => {
  const { doxeio, rb, kryfa, v3, ui } = stise();
  klik(doxeio, rb()); ui.katastrofi();
  v3.epipedo('ΚΟΥΦΩΜΑΤΑ', true);
  assert.equal(kryfa.size, 0);
});

// ---------- το «Ρολά» μόνο ΠΡΟΣΘΕΤΕΙ απόκρυψη (ορατό = επίπεδο ορατό ΚΑΙ ρολά ανοιχτά) ----------
const KOUF = '1:0,1:1,1:2'.split(',');
const kb = doxeio => doxeio.querySelector('button[data-l3="ΚΟΥΦΩΜΑΤΑ"]');

test('ρολά κλειστά: κλικ στα «Κουφώματα» τα κρύβει όλα, ξανά κλικ δείχνει μόνο τα παράθυρα', () => {
  const { doxeio, rb, kryfa } = stise();
  klik(doxeio, rb());
  assert.equal(kb(doxeio).getAttribute('aria-pressed'), 'true');
  klik(doxeio, kb(doxeio));
  assert.deepEqual([...kryfa].sort(), KOUF, 'το επίπεδο κρύφτηκε ολόκληρο (και ο ΟΔΗΓΟΣ_2)');
  assert.equal(kb(doxeio).getAttribute('aria-pressed'), 'false');
  assert.ok(!kryfa.has('1:3'), 'οι τοιχοποιίες δεν πειράζονται');
  klik(doxeio, kb(doxeio));
  assert.deepEqual([...kryfa].sort(), ['1:0', '1:2'], 'φαίνεται το παράθυρο, όχι τα ρολά (ούτε ο ΟΔΗΓΟΣ_2)');
  assert.equal(kb(doxeio).getAttribute('aria-pressed'), 'true');
  assert.equal(rb().getAttribute('aria-checked'), 'false');
});

test('ρολά ανοιχτά: τα «Κουφώματα» κρύβουν και δείχνουν και τα ρολά τους', () => {
  const { doxeio, kryfa } = stise();
  klik(doxeio, kb(doxeio));
  assert.deepEqual([...kryfa].sort(), KOUF);
  klik(doxeio, kb(doxeio));
  assert.equal(kryfa.size, 0);
});

test('όλοι οι συνδυασμοί Ρολά × Κουφώματα × Όλα/Κανένα × όροφος: ορατό ⇔ επίπεδο ορατό ΚΑΙ (όχι ρολό ή ρολά ανοιχτά)', () => {
  for (const rolaAnoixta of [true, false]) for (const koufOrata of [true, false]) for (const arxi of ['ola', 'kanena']) for (const oroi of [['1'], ['2'], ['1', '2']]) {
    const { doxeio, rb, kryfa, v3 } = stise({ oratoi: ['1', '2'] });   // και οι δύο φορτωμένοι· μετά αλλαγή ορόφου
    const pes = `ρολά ${rolaAnoixta}, κουφώματα ${koufOrata}, ${arxi}, όροφοι ${oroi}`;
    klik(doxeio, doxeio.querySelector(`button[data-ep="${arxi}"]`));
    if (!rolaAnoixta) klik(doxeio, rb());
    v3.allakseOrofous(oroi);
    // το επίπεδο ΚΟΥΦΩΜΑΤΑ στην επιθυμητή κατάσταση με κλικ (όπως ο χρήστης), μόνο αν δεν είναι ήδη εκεί
    const b = kb(doxeio);
    if (!b.disabled && (b.getAttribute('aria-pressed') === 'true') !== koufOrata) klik(doxeio, b);
    if (!b.disabled) assert.equal(b.getAttribute('aria-pressed'), String(koufOrata), pes);
    for (const o of oroi) OROFOI[o].forEach((f, id) => {
      const epipedoOrato = f.ly === 'ΚΟΥΦΩΜΑΤΑ' ? (b.disabled ? arxi === 'ola' : koufOrata) : arxi === 'ola';
      const orato = epipedoOrato && (rolaAnoixta || !einaiRolo(f));
      assert.equal(!kryfa.has(`${o}:${id}`), orato, `${pes}: ${o}:${id} ${f.p}`);
    });
    assert.equal(rb().getAttribute('aria-checked'), String(rolaAnoixta), pes);
  }
});

test('επίπεδο μόνο με ρολά, ρολά κλειστά: κενό (απενεργό)· το άνοιγμα των ρολών τα ξαναδείχνει', () => {
  const { doxeio, rb, kryfa, v3 } = stise({ oratoi: ['2'] });
  klik(doxeio, rb());
  assert.ok(kryfa.has('2:1') && kryfa.has('2:2'));
  assert.equal(kb(doxeio).disabled, true, 'στον όροφο 2 τα ΚΟΥΦΩΜΑΤΑ είναι μόνο ρολά');
  klik(doxeio, rb());
  assert.equal(kryfa.size, 0, 'το επίπεδο δεν ήταν κρυμμένο: τα ρολά ξαναφαίνονται');
  assert.equal(kb(doxeio).disabled, false);
  v3.allakseOrofous(['1']);
  assert.equal(kb(doxeio).getAttribute('aria-pressed'), 'true');
});
