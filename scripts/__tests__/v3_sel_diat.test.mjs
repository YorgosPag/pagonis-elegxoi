// ΣΕΛ-ΔΙΑΤ (#679): σύνδεση πίνακα ↔ 3D (ορατός στόχος, πέρασμα, εστίαση, roving tabindex, κλικ → επιλογή, 3D → γραμμή).
import test from 'node:test';
import assert from 'node:assert/strict';
import { proepisimansi } from '../../public/v3/proepisimansi.js';
import {
  stoxosAkinitou, xoroiAkinitou, mesaStoKouti, kodikoiStoixeiou, grammiMeKodiko, deseGrammesPinaka, valeStylDiataxis,
  syndeseSelida, CSS_DIATAXIS, KLASI_PROEP, KLASI_EPIL, KLASI_SOMATOS, KLASI_STATHERO,
} from '../../public/v3/sel_diat.js';

const katagrafi = () => { const l = []; const f = s => { l.push(s); return true; }; f.l = l; return f; };

// Όροφος: δύο ακίνητα δίπλα-δίπλα (x 0..4 και 4..8), ύψος 0..3.
const feats = [
  { ifc: 'IfcWall', bb: [0, 0, 0, 4, 3, 0.2] },                                       // 0 τοίχος του K-QQ-1.01
  { ifc: 'IfcSpace', kod: 'K-QQ-1.01', bb: [0, 0, 0, 4, 3, 4] },                      // 1 χώρος
  { ifc: 'IfcSpace.INTERNAL', kod: 'K-QQ-1.01 ΗΜ-1', zoni: 'K-QQ-1.01', bb: [0, 0, 4, 4, 3, 6] }, // 2 ημιυπαίθριος
  { ifc: 'IfcSpace', kod: 'K-QQ-1.010', bb: [20, 0, 0, 24, 3, 4] },                   // 3 άλλο ακίνητο
  { ifc: 'IfcWindow', bb: [1, 1, 5.8, 2, 2, 6.1] },                                   // 4 κούφωμα στον ημιυπαίθριο
  { ifc: 'IfcSlab', bb: [0, 3, 0, 4, 3.3, 4] },                                       // 5 πλάκα από πάνω (όριο οροφής)
  { ifc: 'IfcWall', bb: [0, 6, 0, 4, 9, 0.2] },                                       // 6 τοίχος του επάνω ορόφου
  { ifc: 'IfcSpace', kod: 'K-QQ-1.02', bb: [20, 0, 0, 24, 3, 4] },                    // 7 χώρος χωρίς ορατά
];

test('xoroiAkinitou: οι IfcSpace του ακινήτου (kod ή ζώνη), ακριβής κωδικός', () => {
  assert.deepEqual(xoroiAkinitou(feats, ' K-QQ-1.01 '), [1, 2]);
  assert.deepEqual(xoroiAkinitou(feats, ''), []);
});

test('mesaStoKouti: κέντρο x/z με ανοχή και y ανάμεσα σε δάπεδο και οροφή', () => {
  const B = feats[1].bb;
  assert.ok(mesaStoKouti(feats[0], B));
  assert.ok(!mesaStoKouti(feats[6], B));
  assert.ok(!mesaStoKouti({ bb: [10, 0, 0, 11, 3, 1] }, B));
  assert.ok(!mesaStoKouti({}, B));
});

test('stoxosAkinitou: τα ΟΡΑΤΑ στοιχεία μέσα στους χώρους (οι IfcSpace είναι κρυφοί)', () => {
  const s = stoxosAkinitou(feats, 1, 'K-QQ-1.01');
  assert.equal(s.orofos, '1');
  assert.deepEqual(s.ids, [0, 4, 5]);
  assert.deepEqual(stoxosAkinitou(feats, 1, 'K-QQ-1.02').ids, [7]);  // χωρίς ορατά: οι ίδιοι οι χώροι
  assert.equal(stoxosAkinitou(feats, 1, 'K-ΧΧ'), null);
  assert.equal(stoxosAkinitou(feats, null, 'K-QQ-1.01'), null);
});

test('kodikoiStoixeiou: χώρος → kod / ζώνη· τοίχος → οι χώροι που τον περιέχουν', () => {
  assert.deepEqual(kodikoiStoixeiou(feats[2], feats), ['K-QQ-1.01 ΗΜ-1', 'K-QQ-1.01']);
  assert.deepEqual(kodikoiStoixeiou(feats[4], feats), ['K-QQ-1.01']);
  assert.deepEqual(kodikoiStoixeiou(feats[6], feats), []);
  assert.deepEqual(kodikoiStoixeiou(null), []);
  const gr = ['K-QQ-1.02', 'K-QQ-1.01'].map(t => ({ t }));
  assert.equal(grammiMeKodiko(gr, kodikoiStoixeiou(feats[2], feats), r => r.t), gr[1]);
  assert.equal(grammiMeKodiko(gr, ['X'], r => r.t), null);
});

test('CSS: sticky μόνο με το κουμπί, χωρίς δεκαεξαδικά (ADR-0017)', () => {
  assert.doesNotMatch(CSS_DIATAXIS, /#[0-9a-f]{3,8}\b/i);
  for (const kanonas of CSS_DIATAXIS.split('}')) {
    if (/position:sticky|height:/.test(kanonas)) assert.match(kanonas, new RegExp(KLASI_STATHERO), kanonas);
  }
  let s = null;
  const egg = { createElement: () => ({}), head: { querySelector: () => s, append: x => { s = x; } } };
  assert.ok(valeStylDiataxis(egg));
  assert.equal(valeStylDiataxis(egg), null);   // μία φορά
});

// ---- ελάχιστο DOM ----
class Klaseis {
  constructor() { this.s = new Set(); }
  add(...k) { k.forEach(x => this.s.add(x)); } remove(...k) { k.forEach(x => this.s.delete(x)); } contains(k) { return this.s.has(k); }
  toggle(k, n) { if (n ?? !this.s.has(k)) this.s.add(k); else this.s.delete(k); return this.s.has(k); }
}
function stoixeio(extra = {}) {
  const ak = {}, attr = {};
  return {
    ak, attr, classList: new Klaseis(), dataset: {},
    addEventListener: (t, f) => { ak[t] = f; }, removeEventListener: (t, f) => { if (ak[t] === f) delete ak[t]; },
    setAttribute: (k, v) => { attr[k] = String(v); }, getAttribute: k => attr[k] ?? null,
    closest: () => null, ...extra,
  };
}
function grammi(kwd, r) {
  const tr = stoixeio({ cells: [{ textContent: kwd }], kliks: 0, skrol: 0, estiaseis: 0 });
  if (r != null) tr.dataset.r = String(r);
  tr.closest = s => (s === 'tr' ? tr : null);
  tr.click = () => { tr.kliks++; tr.pinakas?.ak.click?.({ target: tr }); };
  tr.scrollIntoView = () => { tr.skrol++; };
  tr.focus = () => { tr.estiaseis++; };
  return tr;
}
function pinakas(kwds) {
  const rows = [grammi('Κωδικός', null), ...kwds.map((k, i) => grammi(k, i))];
  const T = stoixeio({ rows, contains: x => rows.includes(x) });
  rows.forEach(r => { r.pinakas = T; });
  return T;
}
const elegktis = fotise => proepisimansi({ fotise });

test('πίνακας: πέρασμα ποντικιού → προ-επισήμανση, έξοδος → σβήσιμο, αφή → τίποτα', () => {
  const T = pinakas(['A', 'B']), fotise = katagrafi();
  deseGrammesPinaka(T, { elegktis: elegktis(fotise), stoxos: tr => ({ orofos: '1', id: tr.dataset.r === '0' ? 5 : 6 }) });
  T.ak.pointerover({ pointerType: 'touch', target: T.rows[1] });
  assert.deepEqual(fotise.l, []);
  T.ak.pointerover({ pointerType: 'mouse', target: T.rows[1] });
  assert.ok(T.rows[1].classList.contains(KLASI_PROEP));
  T.ak.pointerover({ pointerType: 'mouse', target: T.rows[2] });
  assert.ok(!T.rows[1].classList.contains(KLASI_PROEP) && T.rows[2].classList.contains(KLASI_PROEP));
  T.ak.pointerleave({ pointerType: 'mouse' });
  assert.ok(!T.rows[2].classList.contains(KLASI_PROEP));
  assert.deepEqual(fotise.l, [{ orofos: '1', id: 5 }, { orofos: '1', id: 6 }, null]);
});

test('πίνακας: roving tabindex (APG grid), βέλη / Home / End, εστίαση = πέρασμα, Enter / Space = κλικ, Esc', () => {
  const T = pinakas(['A', 'B', 'C']), fotise = katagrafi();
  deseGrammesPinaka(T, { elegktis: elegktis(fotise), stoxos: tr => ({ orofos: '1', id: Number(tr.dataset.r) }) });
  assert.equal(T.attr.role, 'grid');
  assert.deepEqual(T.rows.slice(1).map(r => r.tabIndex), [0, -1, -1]);   // μία στάση Tab για όλο τον πίνακα
  assert.equal(T.rows[0].tabIndex, undefined);                           // η κεφαλίδα δεν εστιάζεται
  let pd = 0;
  const pl = (key, target) => T.ak.keydown({ key, target, preventDefault: () => pd++ });
  pl('ArrowDown', T.rows[1]);
  assert.equal(T.rows[2].estiaseis, 1);
  assert.deepEqual(T.rows.slice(1).map(r => r.tabIndex), [-1, 0, -1]);
  pl('End', T.rows[2]);
  assert.equal(T.rows[3].tabIndex, 0);
  pl('ArrowDown', T.rows[3]);                                            // τέλος: καμία κίνηση
  assert.equal(T.rows[3].tabIndex, 0);
  pl('Home', T.rows[3]);
  assert.equal(T.rows[1].tabIndex, 0);
  T.ak.focusin({ target: T.rows[2] });
  assert.ok(T.rows[2].classList.contains(KLASI_PROEP));
  assert.equal(T.rows[2].tabIndex, 0);
  pl('Enter', T.rows[2]); pl(' ', T.rows[2]);
  assert.equal(T.rows[2].kliks, 2);
  T.ak.keydown({ key: 'Escape', target: T.rows[2] });
  assert.ok(!T.rows[2].classList.contains(KLASI_PROEP));
  assert.deepEqual(fotise.l, [{ orofos: '1', id: 1 }, null]);
  assert.ok(pd >= 5);
});

test('πίνακας: εστίαση μέσα στον πίνακα δεν σβήνει, έξω σβήνει· γραμμή χωρίς στόχο σβήνει', () => {
  const T = pinakas(['A', 'B']), fotise = katagrafi();
  deseGrammesPinaka(T, { elegktis: elegktis(fotise), stoxos: tr => (tr.dataset.r === '0' ? { orofos: '1', id: 1 } : null) });
  T.ak.focusin({ target: T.rows[1] });
  T.ak.focusout({ relatedTarget: T.rows[2] });
  assert.equal(fotise.l.length, 1);
  T.ak.pointerover({ pointerType: 'mouse', target: T.rows[2] });
  assert.deepEqual(fotise.l, [{ orofos: '1', id: 1 }, null]);
});

function selida(kwds) {
  const T = pinakas(kwds), fotise = katagrafi(), akroates = {}, polla = [], styl = [], koumpia = [];
  let xe = 0;
  const kart = stoixeio({ querySelector: () => ({ id: 't2h' }), insertBefore: k => koumpia.push(k) });
  const pw = { skrol: 0, scrollIntoView() { this.skrol++; } };
  const egg = {
    createElement: t => (t === 'button' ? stoixeio({ remove() { this.afairethike = true; } }) : { remove() { this.afairethike = true; } }),
    head: { querySelector: () => null, append: s => styl.push(s) },
    body: { classList: new Klaseis() },
    querySelector: s => (s === '.pw' ? pw : null),
  };
  T.ownerDocument = egg;
  T.parentElement = {};
  T.closest = s => (s === '.card' ? kart : null);
  const P = proepisimansi({ fotise });
  const v3 = {
    perasma: { fotise: k => (k ? P.perase(k) : P.fyge()), proepisimansi: P },
    stoixeia: () => feats,
    mesa: { vres: kwd => (['K-QQ-1.01', 'K-QQ-1.02'].includes(kwd) ? { orofos: '1', akinito: 1 } : null) },
    epilogi: { polla: (l, tropos, apo) => { polla.push({ l, tropos, apo }); akroates.epilogi?.({ orofos: '1', id: l[0].id, apo, ola: l }); } },
    on: (t, f) => { akroates[t] = f; return () => { xe++; delete akroates[t]; }; },
  };
  return { T, fotise, akroates, polla, styl, koumpia, egg, pw, v3, xe: () => xe };
}

test('syndeseSelida: έγγραφο από τον πίνακα, κοινό στιγμιότυπο, γραμμή → ορατά στοιχεία στο 3D', () => {
  const s = selida(['K-QQ-1.02', 'K-QQ-1.01', 'K-ΧΧ']);
  const S = syndeseSelida({ pinakas: s.T, v3: s.v3 });
  assert.ok(S);
  assert.equal(s.styl.length, 1);
  assert.ok(s.egg.body.classList.contains(KLASI_SOMATOS));
  assert.ok(!s.egg.body.classList.contains(KLASI_STATHERO));        // η διάταξη ΔΕΝ αλλάζει χωρίς το κουμπί
  assert.equal(s.T.attr['aria-labelledby'], 't2h');
  s.T.ak.pointerover({ pointerType: 'mouse', target: s.T.rows[2] });
  assert.deepEqual(s.fotise.l, [{ orofos: '1', ids: [0, 4, 5] }]);
  assert.ok(s.T.rows[2].classList.contains(KLASI_PROEP));
  s.T.ak.pointerover({ pointerType: 'mouse', target: s.T.rows[3] });   // κωδικός χωρίς χώρο: σβήνει
  assert.equal(s.fotise.l.at(-1), null);
});

test('syndeseSelida: κλικ σε γραμμή → επιλογή στο 3D (polla)· κλικ σε κουμπί της γραμμής → τίποτα', () => {
  const s = selida(['K-QQ-1.02', 'K-QQ-1.01']);
  syndeseSelida({ pinakas: s.T, v3: s.v3 });
  s.T.rows[2].click();
  assert.equal(s.polla.length, 1);
  assert.deepEqual(s.polla[0].l.map(x => x.id), [0, 4, 5]);
  assert.equal(s.polla[0].tropos, 'nea');
  assert.ok(s.T.rows[2].classList.contains(KLASI_EPIL));
  assert.equal(s.T.rows[2].attr['aria-selected'], 'true');
  assert.ok(!s.T.rows[2].classList.contains('on'));                   // η .on ανήκει στη σελίδα
  s.T.ak.click({ target: { closest: x => (x.startsWith('button') ? {} : s.T.rows[1]) } });
  assert.equal(s.polla.length, 1);
});

test('syndeseSelida: κλικ στο 3D → γραμμή (και από τοίχο), κενό κλικ → καθαρίζει', () => {
  const s = selida(['K-QQ-1.02', 'K-QQ-1.01']);
  syndeseSelida({ pinakas: s.T, v3: s.v3 });
  s.akroates.epilogi({ orofos: '1', id: 2 });                          // ημιυπαίθριος με ζώνη K-QQ-1.01
  assert.ok(s.T.rows[2].classList.contains(KLASI_EPIL));
  assert.equal(s.T.rows[2].skrol, 1);
  s.akroates.epilogi({ orofos: '1', id: 7 });
  assert.ok(s.T.rows[1].classList.contains(KLASI_EPIL) && !s.T.rows[2].classList.contains(KLASI_EPIL));
  s.akroates.epilogi({ orofos: '1', id: 4 });                          // κούφωμα: μέσα στον ημιυπαίθριο
  assert.ok(s.T.rows[2].classList.contains(KLASI_EPIL));
  s.akroates.epilogi({ orofos: '1', id: 6 });                          // στοιχείο χωρίς ακίνητο: καμία γραμμή
  assert.ok(!s.T.rows[2].classList.contains(KLASI_EPIL));
  s.akroates.epilogi({ orofos: '1', id: 2 });
  s.akroates.epilogi(null);
  assert.ok(!s.T.rows[2].classList.contains(KLASI_EPIL));
});

test('syndeseSelida: κουμπί «σταθερό 3D» (aria-pressed) και lyse που καθαρίζει τα πάντα', () => {
  const s = selida(['K-QQ-1.01']);
  const S = syndeseSelida({ pinakas: s.T, v3: s.v3 });
  const k = s.koumpia[0];
  assert.match(k.className, /\bk-btn\b/);
  assert.equal(k.attr['aria-pressed'], 'false');
  k.ak.click();
  assert.ok(s.egg.body.classList.contains(KLASI_STATHERO));
  assert.equal(k.attr['aria-pressed'], 'true');
  assert.equal(s.pw.skrol, 1);
  k.ak.click();
  assert.ok(!s.egg.body.classList.contains(KLASI_STATHERO));
  S.lyse();
  assert.equal(s.xe(), 1);                                             // ο ακροατής του 3D έφυγε
  assert.equal(s.akroates.epilogi, undefined);
  assert.equal(s.T.ak.click, undefined);
  assert.equal(s.T.ak.pointerover, undefined);
  assert.ok(k.afairethike);
  assert.ok(s.styl[0].afairethike);
  assert.ok(!s.egg.body.classList.contains(KLASI_SOMATOS));
});

test('syndeseSelida: χωρίς πίνακα ή μηχανή → null', () => {
  assert.equal(syndeseSelida({ v3: {} }), null);
  assert.equal(syndeseSelida({ pinakas: pinakas([]) }), null);
});
