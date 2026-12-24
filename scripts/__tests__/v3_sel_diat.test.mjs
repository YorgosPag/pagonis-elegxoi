// ΣΕΛ-ΔΙΑΤ (#679): σύνδεση πίνακα ↔ 3D (ορατός στόχος, πέρασμα, εστίαση, roving tabindex, κλικ → επιλογή, 3D → γραμμή).
import test from 'node:test';
import assert from 'node:assert/strict';
import { proepisimansi } from '../../public/v3/proepisimansi.js';
import { mesaStoKouti as mesaStoKoutiAkinitou } from '../../public/v3/mesa_akinito.js';
import {
  stoxosAkinitou, xoroiAkinitou, mesaStoKouti, PERITHORIO, kodikoiStoixeiou, grammiMeKodiko, deseGrammesPinaka, valeStylDiataxis,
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

test('CSS (#690): κάθε απόκρυψη / αλλαγή διάταξης ισχύει μόνο στην όψη 3D ή «δίπλα» (κινητό, έξω από το 3D: τίποτα κρυφό)', () => {
  const kanones = CSS_DIATAXIS.replace(/@media[^{]*\{/g, '').split('}').map(k => k.trim()).filter(k => k.includes('{'));
  for (const k of kanones) {
    const [epilogeis] = k.split('{');
    if (!new RegExp(KLASI_STATHERO).test(epilogeis)) continue;
    for (const e of epilogeis.split(',')) assert.match(e, /\.prov-(3d|dipla)\b/, e.trim());
  }
  assert.match(CSS_DIATAXIS, /\.prov-3d \.k5-pan/);
  assert.match(CSS_DIATAXIS, /\.prov-3d #lyp/);
});

test('mesaStoKouti (#690): η ΙΔΙΑ με του mesa_akinito.js, μόνο με ανοχή', () => {
  const B = [0, 0, 0, 4, 3, 4];
  const f = { bb: [4.1, 0, 1, 4.3, 3, 2] };                     // κέντρο x = 4,2: έξω χωρίς ανοχή, μέσα με 0,35
  assert.ok(!mesaStoKoutiAkinitou(f, B) && mesaStoKouti(f, B) && mesaStoKoutiAkinitou(f, B, PERITHORIO));
  const pano = { bb: [1, 3.2, 1, 2, 6, 2] };                    // όροφος από πάνω: κέντρο y έξω από δάπεδο-οροφή
  assert.ok(!mesaStoKouti(pano, B) && !mesaStoKoutiAkinitou(pano, B));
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

test('syndeseSelida (#690): ο στόχος φυλάγεται ανά κωδικό (ένας υπολογισμός ανά ακίνητο)', () => {
  const s = selida(['K-QQ-1.02', 'K-QQ-1.01']);
  let klisis = 0;
  const vres = s.v3.mesa.vres;
  s.v3.mesa.vres = kwd => { klisis++; return vres(kwd); };
  syndeseSelida({ pinakas: s.T, v3: s.v3 });
  for (let n = 0; n < 3; n++) {
    s.T.ak.pointerover({ pointerType: 'mouse', target: s.T.rows[2] });
    s.T.ak.pointerover({ pointerType: 'mouse', target: s.T.rows[1] });
  }
  assert.equal(klisis, 2);
});

test('syndeseSelida (#696): νέα φόρτωση ορόφων («orofoi») αδειάζει το cache των στόχων', () => {
  const s = selida(['K-QQ-1.02']);
  let klisis = 0;
  const vres = s.v3.mesa.vres;
  s.v3.mesa.vres = kwd => { klisis++; return vres(kwd); };
  syndeseSelida({ pinakas: s.T, v3: s.v3 });
  s.T.ak.pointerover({ pointerType: 'mouse', target: s.T.rows[1] });
  s.T.ak.pointerover({ pointerType: 'mouse', target: s.T.rows[1] });
  assert.equal(klisis, 1);
  s.akroates.orofoi();
  s.T.ak.pointerover({ pointerType: 'mouse', target: s.T.rows[1] });
  assert.equal(klisis, 2, 'νέος υπολογισμός μετά τη φόρτωση');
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
  assert.equal(s.xe(), 2);                                             // οι ακροατές του 3D (epilogi, orofoi) έφυγαν
  assert.equal(s.akroates.epilogi, undefined);
  assert.equal(s.akroates.orofoi, undefined);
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

// #696: τεστ ΣΥΜΠΕΡΙΦΟΡΑΣ (όχι αναζήτηση κειμένου): η ίδια η X.mpesMesa.grammes του index.html τρέχει με ψεύτικο DOM.
async function grammesApoIndex(ctx) {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../../public/index.html', import.meta.url), 'utf8');
  const i = html.indexOf('X.mpesMesa = {'), a = html.indexOf('grammes(T) {', i), b = html.indexOf('enimerose()', a);
  assert.ok(i > 0 && a > i && b > a, 'X.mpesMesa.grammes στο index.html');
  const soma = html.slice(a, b).replace(/,\s*$/, '');
  return new Function('ctx', `with (ctx) { return { ${soma} }; }`)(ctx).grammes;   // sloppy mode: το with δένει τα ονόματα
}
function ctxGrammon({ neo = false, gr = false, n = 3 } = {}) {
  const rows = Array.from({ length: n + 1 }, () => ({ dataset: {}, append() {} }));
  const ctx = { kp: null, MA: null, MAp: null, neo, avail: () => true, vrethike: () => true, mpesAkinito() {}, table2() {},
    document: { createElement: () => ({ append() {} }) }, console, $: () => ({ rows }), prosarmogi: 0 };
  ctx.X = { selDiat: { prosarmose: () => { ctx.prosarmogi++; } } };
  const T = { rows: Array.from({ length: n }, (_, k) => [`K-QQ-1.0${k + 1}`, 'x']) };
  if (gr) T.gr = T.rows.map(() => true);
  return { ctx, rows, T };
}

test('#690/#696: data-kwd σε ΚΑΘΕ γραμμή και prosarmose() πάντα, με ή χωρίς «Μπες μέσα» (T.gr)', async () => {
  for (const [neo, gr] of [[false, false], [false, true], [true, false]]) {
    const { ctx, rows, T } = ctxGrammon({ neo, gr });
    (await grammesApoIndex(ctx))(T);
    assert.deepEqual(rows.slice(1).map(r => r.dataset.kwd), ['K-QQ-1.01', 'K-QQ-1.02', 'K-QQ-1.03'], `neo=${neo} gr=${gr}`);
    assert.equal(rows[0].dataset.kwd, undefined, 'η κεφαλίδα μένει χωρίς κωδικό');
    assert.equal(ctx.prosarmogi, 1, `neo=${neo} gr=${gr}`);
  }
  const { ctx } = ctxGrammon();
  (await grammesApoIndex(ctx))(null);
  assert.equal(ctx.prosarmogi, 0, 'χωρίς πίνακα: τίποτα');
});
