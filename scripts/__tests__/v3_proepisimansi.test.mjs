// ΣΕΛ-ΔΙΑΤ (#679): κοινή λογική προ-επισήμανσης + σύνδεση πίνακα (πέρασμα, εστίαση, κλικ, 3D → γραμμή).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  proepisimansi, kleidiStoxou, stoxosAkinitou, kodikoiStoixeiou, grammiMeKodiko, deseGrammesPinaka,
  valeStylDiataxis, syndeseSelida, KLASI_PROEP, KLASI_SOMATOS, ENTASI_POLLON,
} from '../../public/v3/proepisimansi.js';

const katagrafi = () => { const l = []; const f = s => { l.push(s); return true; }; f.l = l; return f; };

test('kleidiStoxou: ένα ή πολλά στοιχεία, ανεξάρτητα από σειρά και διπλά', () => {
  assert.equal(kleidiStoxou({ orofos: '1', id: 4 }), '1#4');
  assert.equal(kleidiStoxou({ orofos: 1, ids: [9, 2, 9] }), '1#2,9');
  assert.equal(kleidiStoxou({ orofos: 1, ids: [] }), '');
  assert.equal(kleidiStoxou(null), '');
});

test('perase φωτίζει μία φορά, fyge σβήνει μία φορά', () => {
  const fotise = katagrafi(), P = proepisimansi({ fotise });
  assert.equal(P.perase({ orofos: '1', ids: [1, 2] }), true);
  assert.equal(P.perase({ orofos: '1', ids: [2, 1] }), false);   // ίδιος στόχος: κανένα νέο μήνυμα
  assert.equal(P.fyge(), true);
  assert.equal(P.fyge(), false);
  assert.deepEqual(fotise.l, [{ orofos: '1', ids: [1, 2] }, null]);
});

test('καμία νέα προ-επισήμανση όσο κινείται η κάμερα', () => {
  let kin = true;
  const fotise = katagrafi(), P = proepisimansi({ fotise, kineitai: () => kin });
  assert.equal(P.perase({ orofos: '1', id: 3 }), false);
  assert.deepEqual(fotise.l, []);
  kin = false;
  assert.equal(P.perase({ orofos: '1', id: 3 }), true);
  assert.equal(P.trexon(), '1#3');
});

test('άρνηση του 3D (fotise → false) δεν κρατά στόχο', () => {
  const P = proepisimansi({ fotise: s => (s ? false : true) });
  assert.equal(P.perase({ orofos: '1', id: 3 }), false);
  assert.equal(P.trexon(), '');
});

test('κενός στόχος = έξοδος', () => {
  const fotise = katagrafi(), P = proepisimansi({ fotise });
  P.perase({ orofos: '2', id: 0 });
  P.perase(null);
  assert.deepEqual(fotise.l, [{ orofos: '2', id: 0 }, null]);
});

const feats = [
  { ifc: 'IfcWall', n: 'τοίχος' },
  { ifc: 'IfcSpace', kod: 'K-QQ-1.01', bb: [0, 0, 0, 1, 1, 1] },
  { ifc: 'IfcSpace.INTERNAL', kod: 'K-QQ-1.01 ΗΜ-1', zoni: 'K-QQ-1.01', bb: [0, 0, 0, 1, 1, 1] },
  { ifc: 'IfcSpace', kod: 'K-QQ-1.010', bb: [0, 0, 0, 1, 1, 1] },
];

test('stoxosAkinitou: όλοι οι χώροι του ακινήτου (kod ή ζώνη), από το IFC', () => {
  const s = stoxosAkinitou(feats, 1, ' K-QQ-1.01 ');
  assert.ok(s, 'βρέθηκε στόχος');
  assert.equal(s.orofos, '1');
  assert.ok(s.ids.includes(1));
  assert.ok(!s.ids.includes(0) && !s.ids.includes(3));
  assert.equal(stoxosAkinitou(feats, 1, ''), null);
  assert.equal(stoxosAkinitou(feats, 1, 'K-ΧΧ'), null);
});

test('kodikoiStoixeiou + grammiMeKodiko: 3D → γραμμή, πρώτα ο kod', () => {
  assert.deepEqual(kodikoiStoixeiou(feats[2]), ['K-QQ-1.01 ΗΜ-1', 'K-QQ-1.01']);
  assert.deepEqual(kodikoiStoixeiou(null), []);
  const gr = ['K-QQ-1.02', 'K-QQ-1.01'].map(t => ({ t }));
  assert.equal(grammiMeKodiko(gr, kodikoiStoixeiou(feats[2]), r => r.t), gr[1]);
  assert.equal(grammiMeKodiko(gr, ['X'], r => r.t), null);
});

test('ελαφριά απόχρωση για πολλά στοιχεία', () => {
  assert.ok(ENTASI_POLLON > 0 && ENTASI_POLLON < 1);
});

// ---- ελάχιστο DOM για τον πίνακα ----
class Klaseis {
  constructor() { this.s = new Set(); }
  add(k) { this.s.add(k); } remove(k) { this.s.delete(k); } contains(k) { return this.s.has(k); }
  toggle(k, n) { if (n ?? !this.s.has(k)) this.s.add(k); else this.s.delete(k); }
}
function grammi(kwd, r) {
  const tr = { cells: [{ textContent: kwd }], dataset: r == null ? {} : { r: String(r) }, classList: new Klaseis(), kliks: 0, skrol: 0 };
  tr.closest = () => tr;
  tr.click = () => { tr.kliks++; };
  tr.scrollIntoView = () => { tr.skrol++; };
  return tr;
}
function pinakas(kwds) {
  const ak = {}, rows = [grammi('Κωδικός', null), ...kwds.map((k, i) => grammi(k, i))];
  return {
    rows, ak,
    addEventListener: (t, f) => { ak[t] = f; },
    removeEventListener: t => { delete ak[t]; },
    contains: x => rows.includes(x),
  };
}

test('πίνακας: πέρασμα ποντικιού → προ-επισήμανση, έξοδος → σβήσιμο, αφή → τίποτα', () => {
  const T = pinakas(['A', 'B']), fotise = katagrafi();
  const E = proepisimansi({ fotise });
  deseGrammesPinaka(T, { elegktis: E, stoxos: tr => ({ orofos: '1', id: tr.dataset.r === '0' ? 5 : 6 }) });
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

test('πίνακας: πληκτρολόγιο (WCAG 2.1.1): tabindex, εστίαση = πέρασμα, Enter / Space = κλικ, Esc σβήνει', () => {
  const T = pinakas(['A']), fotise = katagrafi();
  deseGrammesPinaka(T, { elegktis: proepisimansi({ fotise }), stoxos: () => ({ orofos: '1', id: 1 }) });
  assert.equal(T.rows[1].tabIndex, 0);
  assert.equal(T.rows[0].tabIndex, undefined);       // η κεφαλίδα δεν εστιάζεται
  T.ak.focusin({ target: T.rows[1] });
  assert.ok(T.rows[1].classList.contains(KLASI_PROEP));
  let pd = 0;
  T.ak.keydown({ key: 'Enter', target: T.rows[1], preventDefault: () => pd++ });
  T.ak.keydown({ key: ' ', target: T.rows[1], preventDefault: () => pd++ });
  assert.equal(T.rows[1].kliks, 2);
  assert.equal(pd, 2);
  T.ak.keydown({ key: 'Escape', target: T.rows[1] });
  assert.ok(!T.rows[1].classList.contains(KLASI_PROEP));
  assert.deepEqual(fotise.l, [{ orofos: '1', id: 1 }, null]);
});

test('πίνακας: εστίαση μέσα στον πίνακα δεν σβήνει, έξω σβήνει', () => {
  const T = pinakas(['A', 'B']), fotise = katagrafi();
  deseGrammesPinaka(T, { elegktis: proepisimansi({ fotise }), stoxos: () => ({ orofos: '1', id: 1 }) });
  T.ak.focusin({ target: T.rows[1] });
  T.ak.focusout({ relatedTarget: T.rows[2] });
  assert.equal(fotise.l.length, 1);
  T.ak.focusout({ relatedTarget: null });
  assert.deepEqual(fotise.l.at(-1), null);
});

test('πίνακας: γραμμή χωρίς στόχο στο 3D σβήνει την προηγούμενη', () => {
  const T = pinakas(['A', 'B']), fotise = katagrafi();
  deseGrammesPinaka(T, { elegktis: proepisimansi({ fotise }), stoxos: tr => (tr.dataset.r === '0' ? { orofos: '1', id: 1 } : null) });
  T.ak.pointerover({ pointerType: 'mouse', target: T.rows[1] });
  T.ak.pointerover({ pointerType: 'mouse', target: T.rows[2] });
  assert.deepEqual(fotise.l, [{ orofos: '1', id: 1 }, null]);
  assert.ok(!T.rows[2].classList.contains(KLASI_PROEP));
});

test('syndeseSelida: γραμμή → χώροι του ακινήτου στο 3D, κλικ στο 3D → γραμμή (αμφίδρομα)', () => {
  const T = pinakas(['K-QQ-1.02', 'K-QQ-1.01']), fotise = katagrafi(), akroates = {};
  const styl = [];
  const egg = { createElement: () => ({}), head: { querySelector: () => null, append: s => styl.push(s) }, body: { classList: new Klaseis() } };
  const v3 = {
    perasma: { fotise }, stoixeia: () => feats,
    mesa: { vres: kwd => (kwd === 'K-QQ-1.01' ? { orofos: '1', akinito: 1 } : null) },
    on: (t, f) => { akroates[t] = f; },
  };
  const S = syndeseSelida({ egg, pinakas: T, v3 });
  assert.ok(S);
  assert.equal(styl.length, 1);
  assert.ok(egg.body.classList.contains(KLASI_SOMATOS));
  T.ak.pointerover({ pointerType: 'mouse', target: T.rows[2] });
  assert.equal(fotise.l.length, 1);
  assert.equal(fotise.l[0].orofos, '1');
  assert.ok(fotise.l[0].ids.includes(1));
  T.ak.pointerover({ pointerType: 'mouse', target: T.rows[1] });   // ο χώρος του K-QQ-1.02 λείπει: σβήνει
  assert.equal(fotise.l.at(-1), null);
  akroates.epilogi({ orofos: '1', id: 2 });                      // ημιυπαίθριος με ζώνη K-QQ-1.01
  assert.ok(T.rows[2].classList.contains('on'));
  assert.equal(T.rows[2].skrol, 1);
  akroates.epilogi(null);                                         // καθάρισμα: η γραμμή μένει όπως είναι
  assert.ok(T.rows[2].classList.contains('on'));
});

test('valeStylDiataxis: μία φορά, με position: sticky', () => {
  let s = null;
  const egg = { createElement: () => ({}), head: { querySelector: () => s, append: x => { s = x; } } };
  valeStylDiataxis(egg);
  valeStylDiataxis(egg);
  assert.match(s.textContent, /position:sticky/);
  assert.match(s.textContent, /max-width:980px/);
});
