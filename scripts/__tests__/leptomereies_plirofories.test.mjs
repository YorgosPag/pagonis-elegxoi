// Πληροφορίες στο πέρασμα του δείκτη στη σελίδα «Λεπτομέρειες»: το μικρό παράθυρο κάθε φύλλου στη λίστα, και το όνομα του
// στοιχείου πάνω στο σχέδιο. Συνθετικά δεδομένα (ADR-0007), ψεύτικο έγγραφο με δικό του ρολόι. Σε Chromium: selida_leptomereies.test.mjs, selida_sxedia.test.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { listaLeptomereion, SELIDA_LEPTOMEREION } from '../../public/leptomereies.js';
import { ALLAGI_MS, ANAMONI_MS, keimenoKokkinon, KLEISIMO_MS, parathyroListas, thesiParathyrou } from '../../public/leptomereies-plirofories.js';
import { daktylioi, DIPLO_KLIK_MS, grammesStoixeiou, INFO_MS, pliroforiesFyllou, simeioMesa, stoixeiaSvg, vresStoixeio } from '../../public/leptomereies-stoixeia.js';
import { aitiaArnisisKataskevis } from '../../public/leptomereies-koina.js';
import { SELIDA_ADEIAS } from '../../public/sxedia.js';
import { aitiaArnisisSvg, elegxosIndex } from '../../public/sxedia-koina.js';
import { INFO_MS as INFO_MS_KATOPSIS } from '../../public/v3/perasma_katopsis.js';
import { ftiaxeSyndesmoStoixeiou } from '../../public/v3/syndesmos_stoixeiou.js';
import { gid } from './statika_fantastika.mjs';

const ana = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const SHA = 'a'.repeat(64);
const lept = (id, k = {}, alla = {}) => ({ id, eidos: 'kataskevi', kodikos: `DOK-${id}`, onoma: `Δοκιμή ${id}`, klimaka: '1:5', katastasi: 'proxeiro', anatheorisi: 'P02', imerominia: '2026-01-31', pigi: 'συνθετικό μοντέλο',
  nomos: null, arxeio: `${id}.svg`, sha256: SHA, bytes: 100, kataskevi: { synergeia: ['ktistes'], katigoria: 'toixoi', ktiria: ['Α'], orofoi: [], thesi: 'θέση δοκιμής', montela: [{ ktirio: 'Α', arxeio: 'a.ifc', sha256: SHA }], apotypoma: SHA, egkrisi: null, ...k }, ...alla });
const leipei = id => lept(id, { montela: [], thesi: null, apotypoma: null }, { katastasi: 'leipei', anatheorisi: null, imerominia: null, pigi: null, arxeio: null, sha256: null, bytes: null });

/** Έγγραφο με όσα χρειάζονται τα δύο modules: συμβάντα που ανεβαίνουν, πλαίσια στην οθόνη, χρόνος που τον προχωρά το τεστ. */
function eggrafo(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const paratirites = [], kare = [];
  class E {
    constructor(tag) { Object.assign(this, { tagName: tag, children: [], attrs: {}, style: {}, akroates: {}, className: '', keim: '', hidden: false, parent: null, r: null, ownerDocument: doc }); }
    get textContent() { return this.keim + this.children.map(c => c.textContent).join(''); }
    set textContent(v) { this.children = []; this.keim = v; }
    get firstChild() { return this.children[0]; }
    append(...c) { for (const x of c) { x.parent = this; this.children.push(x); } }
    after(x) { x.parent = this.parent; this.parent.children.splice(this.parent.children.indexOf(this) + 1, 0, x); }
    replaceChildren(...c) { this.children = []; this.append(...c); }
    contains(x) { for (let e = x; e; e = e.parent) if (e === this) return true; return false; }
    setAttribute(k, v) { this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k] ?? null; }
    removeAttribute(k) { delete this.attrs[k]; }
    matches() { return doc.pliktrologio; }
    querySelector() { return null; }
    addEventListener(k, f) { (this.akroates[k] ??= []).push(f); }
    removeEventListener(k, f) { this.akroates[k] = (this.akroates[k] ?? []).filter(x => x !== f); }
    getBoundingClientRect() { const [x, y, w, h] = this.r ?? [0, 0, 0, 0]; return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h }; }
  }
  const doc = { pliktrologio: true, panoGrammi: null, querySelector: k => (k === '.k-kelyfos' ? doc.panoGrammi : null), createElement: tag => new E(tag), createElementNS: (_, tag) => new E(tag) };
  doc.documentElement = Object.assign(new E('html'), { clientWidth: 1280, clientHeight: 800 });
  doc.body = new E('body'); doc.head = new E('head');
  doc.documentElement.append(doc.head, doc.body);
  for (const k of ['addEventListener', 'removeEventListener']) doc[k] = E.prototype[k];
  doc.akroates = {};
  doc.defaultView = { setTimeout, clearTimeout, requestAnimationFrame: f => kare.push(f), MutationObserver: class { constructor(f) { this.f = f; } observe(e) { paratirites.push([e, this.f]); } } };
  /** Συμβάν στο e, που ανεβαίνει ως το έγγραφο (όσα ανεβαίνουν). */
  const symvan = (e, type, alla = {}) => {
    const ev = { type, target: e, pointerType: 'mouse', buttons: 0, clientX: 0, clientY: 0, timeStamp: 0, preventDefault() { ev.stamatise = true; }, ...alla };
    for (let x = e; x; x = ['focus', 'blur', 'pointerenter', 'pointerleave'].includes(type) ? null : x.parent) for (const f of [...(x.akroates[type] ?? [])]) f(ev);
    if (!['focus', 'blur', 'pointerenter', 'pointerleave'].includes(type)) for (const f of [...(doc.akroates[type] ?? [])]) f(ev);
    return ev;
  };
  return { doc, symvan, perase: ms => t.mock.timers.tick(ms), zografise: () => { for (const f of kare.splice(0)) f(); }, allaxeStyl: e => { for (const [x, f] of paratirites) if (x === e) f(); } };
}
const ola = e => [e, ...e.children.flatMap(ola)];

// ---------- ευρετήριο ----------
test('κόκκινες σημειώσεις στο ευρετήριο: προαιρετικές, και λάθος τους σταματά το ανέβασμα χωρίς να κλείνει τη σελίδα', () => {
  const index = s => elegxosIndex({ v: 1, sxedia: [s] }), K = [{ poios: 'Στατικός', plithos: 3 }, { poios: null, plithos: 1 }];
  for (const [kokkina, prepei] of [[undefined, null], [null, null], [[], []], [K, K], [[{ ...K[0], allo: 1 }], [K[0]]]]) {
    const { sxedia, lathi } = index(lept('a1', { kokkina }));
    assert.deepEqual([lathi, sxedia[0].kataskevi.kokkina], [[], prepei]);
  }
  for (const kokkina of [{}, 'πολλά', [null], [{ plithos: 1 }], [{ poios: '', plithos: 1 }], [{ poios: 'Α', plithos: 0 }], [{ poios: 'Α', plithos: 1.5 }], [K[0], K[0]], [{ poios: 'Α'.repeat(61), plithos: 1 }]]) {
    const { sxedia, lathi, sxima } = index(lept('a1', { kokkina }));
    assert.deepEqual([lathi.length, sxima, sxedia[0].kataskevi.kokkina], [1, [], null], JSON.stringify(kokkina));
    assert.match(lathi[0], /kataskevi\.kokkina/);
  }
  assert.match(index({ ...leipei('l1'), kataskevi: { ...leipei('l1').kataskevi, kokkina: [] } }).lathi.join(), /που λείπει δεν έχει κόκκινες/);
});

test('κόκκινες σημειώσεις: πόσες και ποιος τις απαντά· όταν δεν το ξέρουμε δεν γράφεται «0»', () => {
  assert.deepEqual([undefined, null, [], [{ poios: 'Στατικός', plithos: 3 }], [{ poios: null, plithos: 2 }], [{ poios: 'Στατικός', plithos: 3 }, { poios: null, plithos: 1 }]].map(keimenoKokkinon),
    [null, null, 'καμία', '3, απαντά: Στατικός', '2, δεν έχει οριστεί ποιος απαντά', '4, απαντούν: Στατικός 3, δεν έχει οριστεί ποιος 1']);
});

// ---------- παράθυρο της λίστας ----------
test('παράθυρο: δίπλα στη λίστα, και σε μία στήλη κάτω ή πάνω από τη γραμμή, πάντα μέσα στην οθόνη', () => {
  const g = (x, y, w, h) => ({ left: x, top: y, right: x + w, bottom: y + h }), D = { w: 300, h: 340 };
  assert.deepEqual(thesiParathyrou(g(12, 200, 340, 60), g(0, 60, 380, 700), D, { vw: 1280, vh: 800 }), { left: 384, top: 200 });
  assert.deepEqual(thesiParathyrou(g(12, 700, 340, 60), g(0, 60, 380, 700), D, { vw: 1280, vh: 800 }), { left: 384, top: 456 }, 'χαμηλή γραμμή');
  assert.deepEqual(thesiParathyrou(g(12, 100, 351, 60), g(0, 60, 375, 2000), D, { vw: 375, vh: 812 }), { left: 12, top: 164 }, 'κινητό');
  assert.deepEqual(thesiParathyrou(g(12, 600, 351, 60), g(0, 60, 375, 2000), D, { vw: 375, vh: 812 }), { left: 12, top: 256 }, 'κινητό, χαμηλή γραμμή: από πάνω της');
  const K = { vw: 390, vh: 812, arxi: 52 }, psilo = { w: 300, h: 370 };
  assert.deepEqual(thesiParathyrou(g(12, 385, 366, 110), g(0, 60, 390, 3000), psilo, K), { left: 12, top: 438 }, 'από πάνω θα έμπαινε κάτω από τη σταθερή επάνω γραμμή');
  assert.equal(thesiParathyrou(g(12, 20, 340, 60), g(0, 0, 380, 700), D, { vw: 1280, vh: 800, arxi: 52 }).top, 56);
  assert.equal(thesiParathyrou(g(12, 385, 366, 110), g(0, 60, 390, 3000), { w: 300, h: 900 }, K).top, 56, 'πιο ψηλό από την οθόνη: η αρχή του φαίνεται');
});

test('παράθυρο: μετρά την επάνω γραμμή της σελίδας, και κλείνει όταν η γραμμή του κρυφτεί πίσω της', t => {
  const l = stiseLista(t, [lept('a1')]);
  l.doc.panoGrammi = l.doc.createElement('header'); l.doc.panoGrammi.r = [0, 0, 1280, 52];
  l.riza.r = [0, -900, 380, 3000]; l.li(0).r = [12, 20, 340, 60];
  l.symvan(l.info(0), 'click');
  assert.deepEqual([l.anoixto(), l.kouti.style.top], ['DOK-a1', '56px']);
  l.li(0).r = [12, -20, 340, 60]; l.symvan(l.riza, 'scroll');
  assert.equal(l.anoixto(), null);
});

function stiseLista(t, sxedia, eikona) {
  const o = eggrafo(t), riza = o.doc.createElement('nav');
  o.doc.body.append(riza);
  riza.r = [0, 60, 380, 700];
  const L = listaLeptomereion(riza, sxedia, { href: id => `?sxedio=${id}`, otanEpilogi() {}, search: () => '?ergo=x', allaxe() {}, eikona });
  const kouti = riza.children.at(-1), lis = () => ola(riza).filter(e => e.tagName === 'li');
  lis().forEach((li, i) => { li.r = [12, 200 + 70 * i, 340, 60]; });
  return { ...o, riza, L, kouti, li: i => lis()[i], a: i => ola(lis()[i]).find(e => e.tagName === 'a'), info: i => ola(lis()[i]).find(e => /lp-info/.test(e.className)), anoixto: () => (kouti.hidden ? null : kouti.children[0].children[0].textContent) };
}

test('λίστα με ποντίκι: ανοίγει μετά από λίγο, μένει όσο ο δείκτης είναι πάνω του, κλείνει με Esc και όταν ο δείκτης φύγει', t => {
  const l = stiseLista(t, [lept('a1', { kokkina: [{ poios: 'Στατικός', plithos: 3 }] }), lept('a2'), leipei('a3')]);
  assert.equal(l.kouti.className, 'lp-parathyro');
  l.symvan(l.li(0), 'pointerenter');
  assert.equal(l.anoixto(), null, 'πέρασμα χωρίς στάση: τίποτα');
  l.perase(ANAMONI_MS);
  assert.equal(l.anoixto(), 'DOK-a1');
  assert.deepEqual(ola(l.kouti).filter(e => ['dt', 'dd'].includes(e.tagName)).map(e => e.textContent), ['Αναθεώρηση', 'P02', 'Κλίμακα', '1:5', 'Κόκκινες σημειώσεις', '3, απαντά: Στατικός']);
  assert.ok(l.kouti.textContent.includes('Δοκιμή a1') && l.kouti.textContent.includes('ΠΡΟΧΕΙΡΟ, όχι για κατασκευή'));
  assert.equal(l.a(0).attrs['aria-describedby'], l.kouti.id);
  l.symvan(l.li(0), 'pointerleave'); l.perase(KLEISIMO_MS - 1);
  l.symvan(l.kouti, 'pointerenter'); l.perase(60_000);
  assert.equal(l.anoixto(), 'DOK-a1', 'ο δείκτης πάνω στο παράθυρο: μένει');
  l.symvan(l.kouti, 'pointerleave'); l.symvan(l.li(1), 'pointerenter'); l.perase(ALLAGI_MS);
  assert.equal(l.anoixto(), 'DOK-a2');
  assert.ok(!l.kouti.textContent.includes('Κόκκινες'), 'το ευρετήριο δεν το λέει: ούτε εμείς');
  assert.ok(!('aria-describedby' in l.a(0).attrs));
  l.symvan(l.doc.body, 'keydown', { key: 'Escape' });
  assert.equal(l.anoixto(), null);
  assert.deepEqual(['keydown', 'pointerdown', 'scroll'].map(k => (l.doc.akroates[k] ?? []).length), [0, 0, 0], 'κλειστό: κανένας ακροατής στο έγγραφο');
  l.symvan(l.li(0), 'pointerenter'); l.perase(ANAMONI_MS); l.symvan(l.li(0), 'pointerleave'); l.perase(KLEISIMO_MS);
  assert.equal(l.anoixto(), null);
  assert.equal(l.info(2), undefined, 'φύλλο που λείπει: τα λέει όλα η γραμμή του');
});

test('λίστα: το Esc που έκλεισε το παράθυρο δεν φτάνει στην αναζήτηση, το επόμενο φτάνει', t => {
  const l = stiseLista(t, [lept('a1'), lept('a2')]), pedio = ola(l.riza).find(e => e.tagName === 'input'), esc = () => !!l.symvan(pedio, 'keydown', { key: 'Escape' }).stamatise;
  l.symvan(l.li(0), 'pointerenter'); l.perase(ANAMONI_MS);
  assert.deepEqual([l.anoixto(), esc(), l.anoixto(), esc()], ['DOK-a1', true, null, false]);
});

test('λίστα με πληκτρολόγιο και με άγγιγμα· το άνοιγμα του σχεδίου, η κύλιση και το φιλτράρισμα το κλείνουν', t => {
  const l = stiseLista(t, [lept('a1'), lept('a2')]);
  l.symvan(l.a(0), 'focus');
  assert.equal(l.anoixto(), 'DOK-a1', 'με την εστίαση, αμέσως');
  l.symvan(l.li(1), 'pointerenter'); l.perase(ALLAGI_MS); l.symvan(l.li(1), 'pointerleave'); l.perase(KLEISIMO_MS);
  assert.equal(l.anoixto(), 'DOK-a1', 'ο δείκτης πέρασε από αλλού: ξανά της γραμμής με την εστίαση');
  l.symvan(l.a(0), 'click', { button: 0 });
  assert.equal(l.anoixto(), null, 'το σχέδιο άνοιξε');
  l.symvan(l.a(0), 'blur');
  l.doc.pliktrologio = false;
  l.symvan(l.a(1), 'focus');
  assert.equal(l.anoixto(), null, 'εστίαση από κλικ');
  l.symvan(l.li(0), 'pointerenter', { pointerType: 'touch' }); l.perase(60_000);
  assert.equal(l.anoixto(), null, 'άγγιγμα: μόνο με το κουμπί');
  l.symvan(l.info(0), 'click');
  assert.deepEqual([l.anoixto(), l.info(0).attrs['aria-expanded'], l.info(0).attrs['aria-describedby']], ['DOK-a1', 'true', l.kouti.id], 'το διαβάζει ο αναγνώστης οθόνης από το κουμπί');
  l.symvan(l.info(0), 'click');
  assert.deepEqual([l.anoixto(), l.info(0).attrs['aria-expanded'], 'aria-describedby' in l.info(0).attrs], [null, 'false', false]);
  l.symvan(l.li(0), 'pointerenter'); l.perase(ANAMONI_MS); l.symvan(l.info(0), 'click');
  assert.equal(l.anoixto(), 'DOK-a1', 'ποντίκι σε οθόνη αφής: το άνοιξε ήδη το πέρασμα, το πρώτο κλικ δεν το κλείνει');
  l.symvan(l.info(0), 'click');
  assert.equal(l.anoixto(), null);
  l.symvan(l.info(0), 'click'); l.symvan(l.doc.body, 'pointerdown');
  assert.equal(l.anoixto(), null, 'άγγιγμα αλλού');
  l.symvan(l.info(0), 'click'); l.li(0).r = [12, -200, 340, 60]; l.symvan(l.riza, 'scroll');
  assert.equal(l.anoixto(), null, 'η γραμμή κύλησε έξω');
  l.li(0).r = [12, 200, 340, 60];
  l.symvan(l.info(0), 'click');
  const pedio = ola(l.riza).find(e => e.tagName === 'input');
  pedio.value = 'a2'; l.symvan(pedio, 'input');
  assert.equal(l.anoixto(), null, 'η γραμμή του δεν υπάρχει πια');
});

test('προεπισκόπηση: μόνο από τη μνήμη, και η εικόνα αφήνεται όταν κλείσει· ο έλεγχος του μοντέλου ανανεώνει τα σήματα', t => {
  const zitithikan = [], dimiourgia = t.mock.method(URL, 'createObjectURL', () => 'blob:x'), afesi = t.mock.method(URL, 'revokeObjectURL', () => {});
  const l = stiseLista(t, [lept('a1'), lept('a2')], id => { zitithikan.push(id); return id === 'a1' ? '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"/>' : null; });
  assert.deepEqual(zitithikan, [], 'όχι πριν ανοίξει');
  const img = () => ola(l.kouti).find(e => e.tagName === 'img');
  l.symvan(l.info(1), 'click');
  assert.equal(img(), undefined);
  l.symvan(l.info(0), 'click');
  assert.deepEqual([img().src, img().alt, img().style.aspectRatio, dimiourgia.mock.callCount()], ['blob:x', '', '420 / 297', 1]);
  l.L.montela(() => 'allaxe');
  assert.equal(l.anoixto(), 'DOK-a1');
  assert.ok(l.kouti.textContent.includes('Το μοντέλο άλλαξε'));
  l.symvan(l.info(0), 'click');
  assert.equal(afesi.mock.callCount(), dimiourgia.mock.callCount());
  // νέο ευρετήριο: η λίστα ξαναφτιάχνεται στο ίδιο στοιχείο, και το παλιό παράθυρο δεν αφήνει ακροατές πίσω του
  l.symvan(l.info(0), 'click');
  parathyroListas(l.riza, { simata: () => [], zevgi: () => [] });
  assert.equal(l.doc.akroates.keydown.length, 0);
});

test('φορτωτής: η προεπισκόπηση δεν κατεβάζει ποτέ, δείχνει μόνο ό,τι πέρασε τους ελέγχους, και έχει τη σήμανση του φύλλου', () => {
  const k = ana('public/sxedia-fortotis.js'), eikona = /function eikonaApoMnimi\(id\) \{([^]*?)\n {2}\}/.exec(k)[1];
  assert.doesNotMatch(eikona, /keimeno\(|diavase|get\(ref|await/);
  assert.match(eikona, /tote === ypografi\(s\).*simasmeno\(s, arxiko, katastasiMontelou\(/, 'άλλαξε το ευρετήριο: ξανά έλεγχος με το άνοιγμα');
  assert.ok(k.indexOf('elegmena.set(') > k.indexOf('!== s.kataskevi.apotypoma'), 'μετά τον έλεγχο του αποτυπώματος');
  assert.equal(k.match(/elegmena\.set\(/g).length, 1);
});

// ---------- στοιχεία του σχεδίου ----------
const T = (x0, y0, x1, y1) => `M${x0} ${y0}L${x1} ${y0}L${x1} ${y1}L${x0} ${y1}Z`;
const svg = (...s) => `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><title>Δοκιμή</title><defs><path id="g1" data-onoma="γράμμα" d="${T(0, 0, 9, 9)}"/></defs>${s.join('')}</svg>`;
const TOIXOS = `<path data-onoma="Τοίχος δοκιμής" data-yliko="τούβλο &amp; κονίαμα" data-paxos="250" d="${T(100, 50, 150, 200)}" fill="#ccc"/>`;
const MEMVRANI = `<path data-onoma="Μεμβράνη δοκιμής" data-paxos="1.5" d="${T(150, 50, 150.4, 200)}"/>`;
const PLAKA = `<g fill="#999"><path fill="none" data-onoma='Πλάκα "δοκιμής"' data-paxos="180" data-simeiosi="εκκρεμεί στατικός" data-ifc="0123456789ABCDEFGHIJ$_" d="${T(20, 200, 300, 236)}${T(60, 210, 80, 220)}"/></g>`;

test('SVG χωρίς ονόματα: κανένα στοιχείο· με ονόματα: μόνο ό,τι φαίνεται στη θέση που γράφει', () => {
  assert.deepEqual(stoixeiaSvg(svg(`<path d="${T(0, 0, 9, 9)}"/>`).replace(/ data-onoma="[^"]*"/, '')), []);
  const S = stoixeiaSvg(svg(TOIXOS, MEMVRANI, PLAKA));
  assert.deepEqual(S.map(s => [s.onoma, s.yliko, s.paxos, s.simeiosi, s.ifc]), [['Τοίχος δοκιμής', 'τούβλο & κονίαμα', 250, null, null], ['Μεμβράνη δοκιμής', null, 1.5, null, null], ['Πλάκα "δοκιμής"', null, 180, 'εκκρεμεί στατικός', '0123456789ABCDEFGHIJ$_']]);
  assert.deepEqual(S[2].kouti, [20, 200, 300, 236]);
  const p = (alla, d = T(0, 0, 9, 9)) => `<path data-onoma="x" ${alla} d="${d}"/>`;
  for (const [ti, s] of [['μετακινημένο', p('transform="scale(2)"')], ['μέσα σε μετακινημένη ομάδα', `<g transform="translate(5 5)"><g>${p('')}</g></g>`], ['σύμβολο', `<symbol>${p('')}</symbol>`], ['δεύτερο svg', `<svg>${p('')}</svg>`],
    ['σχόλιο', `<!-- ${p('')} -->`], ['καμπύλη', p('', 'M0 0C1 1 2 2 3 3Z')], ['σχετικές συντεταγμένες', p('', 'm0 0l9 0l0 9z')], ['δύο κορυφές', p('', 'M0 0L9 9')], ['κενό όνομα', p('').replace('"x"', '" "')]]) {
    assert.deepEqual(stoixeiaSvg(svg(s)), [], ti);
  }
  assert.equal(stoixeiaSvg(svg(`<g transform="scale(2)"><path d="M0 0L1 1"/></g>`, p(''))).length, 1, 'μετά από μετακινημένη ομάδα');
  assert.deepEqual(stoixeiaSvg(svg(p('data-paxos="80 mm" data-ifc="λάθος"'))).map(s => [s.paxos, s.ifc]), [[null, null]]);
  const [m] = stoixeiaSvg(svg(p(`data-paxos="180" data-simeiosi="εκκρεμεί στατικός, ${'α'.repeat(150)}"`))), grammi = grammesStoixeiou(m)[1];
  assert.equal(m.simeiosi.length, 160);
  assert.match(grammi, /^Πάχος 180 mm, εκκρεμεί στατικός, α+…$/, 'μεγάλη σημείωση κόβεται, δεν χάνεται: ποτέ πάχος που μοιάζει οριστικό');
  assert.equal(stoixeiaSvg(svg(p('').replace('"x"', `"${'x'.repeat(161)}"`)))[0].onoma, `${'x'.repeat(159)}…`, 'χωρίς όνομα θα φαινόταν στη θέση του ό,τι είναι από κάτω');
  for (const s of [svg(TOIXOS, MEMVRANI, PLAKA)]) assert.deepEqual([aitiaArnisisSvg(s), aitiaArnisisKataskevis(s, lept('a1'))], [null, null], 'το φύλλο με γνωρίσματα γίνεται δεκτό');
  assert.deepEqual(daktylioi('M0,0 L10,0 10,5.5 L-1e1 .5Z'), [[[0, 0], [10, 0], [10, 5.5], [-10, 0.5]]]);
  for (const d of ['', 'M0 0L9 0L9', 'L0 0L9 0L9 9Z', '0 0 9 0 9 9', 'M0 0L9 0L9 9Z<script>']) assert.equal(daktylioi(d), null, d);
});

test('κάτω από τον δείκτη: ό,τι ζωγραφίστηκε τελευταίο, όχι η τρύπα, και η λεπτή στρώση λίγο δίπλα της', () => {
  const S = stoixeiaSvg(svg(TOIXOS, MEMVRANI, PLAKA, `<path data-onoma="Πλακίδιο δοκιμής" d="${T(110, 60, 130, 80)}"/>`)), se = (x, y, r = 1) => vresStoixeio(S, [x, y], r)?.onoma ?? null;
  assert.deepEqual([se(105, 100), se(120, 70), se(150.2, 100), se(149.3, 100), se(151.1, 100), se(148, 100), se(151.6, 100)], ['Τοίχος δοκιμής', 'Πλακίδιο δοκιμής', 'Μεμβράνη δοκιμής', 'Μεμβράνη δοκιμής', 'Μεμβράνη δοκιμής', 'Τοίχος δοκιμής', null]);
  assert.deepEqual([se(30, 215), se(70, 215), se(400, 10)], ['Πλάκα "δοκιμής"', null, null], 'τρύπα');
  assert.equal(se(149.3, 100, 0.1), 'Τοίχος δοκιμής', 'σε μεγάλο ζουμ η ανοχή μικραίνει');
  assert.deepEqual(simeioMesa(S[0], [0, 0, 420, 297]), [125, 125]);
  assert.deepEqual(simeioMesa(S[2], [0, 0, 420, 297]), [190, 218], 'μέσα στο υλικό, όχι στην τρύπα');
  assert.deepEqual([simeioMesa(S[0], [140, 0, 420, 100]), simeioMesa(S[0], [200, 0, 420, 297])], [[145, 75], null]);
  assert.deepEqual(S.slice(0, 3).map(grammesStoixeiou), [['Τοίχος δοκιμής', 'τούβλο & κονίαμα', 'Πάχος 250 mm'], ['Μεμβράνη δοκιμής', 'Πάχος 1,5 mm'], ['Πλάκα "δοκιμής"', 'Πάχος 180 mm, εκκρεμεί στατικός', 'IFC 0123456789ABCDEFGHIJ$_']]);
});

/** Στρώσεις η μία δίπλα στην άλλη, με αυτά τα πάχη, από το x = 100: σε κάθε εικοστό του πάχους κάθε μίας, βρίσκεται η ίδια; */
function sarosi(paxi, anoxi) {
  let x = 100;
  const oria = paxi.map(p => { const o = [x, x + p]; x += p; return o; }), S = stoixeiaSvg(svg(...oria.map(([a, b], i) => `<path data-onoma="${i}" d="${T(a, 0, b, 250)}"/>`)));
  return oria.map(([a, b], i) => Array.from({ length: 19 }, (_, n) => vresStoixeio(S, [a + (b - a) * (n + 1) / 20, 100], anoxi)?.onoma === String(i)));
}

test('κάτω από τον δείκτη: κάθε στρώση πιάνεται τουλάχιστον στο μεσαίο μισό της, όσο λεπτοί κι αν είναι οι γείτονες', () => {
  for (const [paxi, anoxi] of [[[3, 10, 3], 4], [[10, 30, 10], 12], [[3, 3, 3, 3], 4], [[0.4, 3, 0.4, 5, 1], 4], [[10, 26, 10], 12], [[2, 60, 0.5, 8, 3], 12], [[1, 1.2, 1.4], 4]]) {
    sarosi(paxi, anoxi).forEach((sosto, i) => assert.ok(sosto.slice(5, 14).every(Boolean), `${paxi} με ανοχή ${anoxi}: στρώση ${i}: ${sosto.map(Number).join('')}`));
  }
  assert.deepEqual(sarosi([3, 3], 4).map(s => s.every(Boolean)), [true, true], 'ίδιο πάχος: καμία δεν παίρνει από την άλλη');
  assert.equal(sarosi([0.4, 30], 4)[1][0], false, 'η μεμβράνη πιάνεται και λίγο μέσα στον παχύ γείτονά της');
});

test('κάτω από τον δείκτη: λεπτή στρώση που τη σκεπάζει κάτι ζωγραφισμένο μετά δεν κερδίζει', () => {
  const p = (o, d) => `<path data-onoma="${o}" d="${d}"/>`, S = stoixeiaSvg(svg(p('Σοβάς', T(100, 0, 103, 200)), p('Πλάκα', T(50, 80, 300, 120)))), se = (x, y, r = 2) => vresStoixeio(S, [x, y], r)?.onoma ?? null;
  assert.deepEqual([se(101.5, 100), se(101.5, 100, 0.2), se(99.5, 100), se(104, 100)], ['Πλάκα', 'Πλάκα', 'Πλάκα', 'Πλάκα']);
  assert.deepEqual([se(101.5, 50), se(99, 50), se(104, 150), se(97, 50)], ['Σοβάς', 'Σοβάς', 'Σοβάς', null], 'εκεί που φαίνεται');
  const K = stoixeiaSvg(svg(p('Κρυμμένη', T(100, 0, 101, 100)), p('Τοίχος', T(80, 0, 102, 100))));
  assert.equal(vresStoixeio(K, [103, 50], 4), null, 'ούτε από το κενό δίπλα στο στοιχείο που τη σκεπάζει');
});

test('μεμβράνη γύρω από κολόνα είναι λεπτή, και το πληκτρολόγιο βρίσκει υλικό σε σχήμα Γ και σε δύο κομμάτια', () => {
  const p = d => stoixeiaSvg(svg(`<path data-onoma="x" d="${d}"/>`))[0], gyro = p(T(100, 100, 200, 200) + T(101, 101, 199, 199));
  assert.equal(gyro.platos, 1);
  assert.equal(vresStoixeio([gyro], [99.5, 150], 2), gyro);
  assert.equal(vresStoixeio([gyro], [150, 150], 2), null);
  assert.ok(Math.abs(p(T(0, 0, 100, 2) + T(0, 50, 100, 52)).platos - 2) < 0.1, 'δύο κομμάτια δίπλα δίπλα δεν είναι τρύπα');
  for (const [ti, s, parathyro] of [['Γ με ορατό μόνο το κάτω σκέλος', p('M10 10L20 10L20 90L90 90L90 100L10 100Z'), [30, 0, 420, 297]], ['δύο κομμάτια με κενό στη μέση', p(T(100, 100, 200, 110) + T(100, 130, 200, 140)), [0, 0, 420, 297]]]) {
    const q = simeioMesa(s, parathyro);
    assert.ok(q && vresStoixeio([s], q, 0) === s && q[0] > parathyro[0], `${ti}: ${q}`);
  }
});

/** Φύλλο 420 × 297 σε 840 × 594 px, δηλαδή 2 px ανά mm, με την πάνω αριστερή γωνία του στο (100, 100) της οθόνης. */
function stiseFyllo(t, epiloges) {
  const o = eggrafo(t), skini = o.doc.createElement('div'), img = o.doc.createElement('img');
  o.doc.body.append(skini);
  skini.append(img);
  skini.setAttribute('aria-label', 'Φύλλο.');
  skini.r = [100, 100, 900, 650]; img.r = [100, 100, 840, 594];
  Object.assign(img.style, { left: '0px', top: '0px', width: '840px', height: '594px' });
  const I = pliroforiesFyllou(skini, img, epiloges), etiketa = () => o.doc.body.children.find(e => /lp-ypodeixi/.test(e.className));
  const se = (x, y) => ({ clientX: 100 + 2 * x, clientY: 100 + 2 * y });
  return { ...o, skini, img, I, se, tonismos: () => { const e = skini.children.find(x => x.tagName === 'svg'); return e && e.style.display !== 'none' ? e : null; },
    etiketa, leei: () => { const e = etiketa(); return e && !e.hidden ? e.children.map(c => c.textContent) : null; },
    pontiki(x, y, alla) { o.symvan(skini, 'pointermove', { ...se(x, y), ...alla }); o.zografise(); } };
}

test('σχέδιο με ποντίκι: τονισμός αμέσως, όνομα μετά από στάση· Esc, σύρσιμο, ζουμ και έξοδος τα σβήνουν', t => {
  const s = stiseFyllo(t);
  s.I.fyllo(svg('<path d="M0 0L9 0L9 9Z"/>').replace(/ data-onoma="[^"]*"/, ''));
  s.pontiki(120, 100); s.perase(60_000);
  assert.deepEqual([s.tonismos(), s.leei(), s.skini.children.length, s.skini.attrs['aria-label']], [null, null, 1, 'Φύλλο.'], 'φύλλο χωρίς ονόματα: όπως πριν');
  s.I.fyllo(svg(TOIXOS, MEMVRANI, PLAKA));
  assert.match(s.skini.attrs['aria-label'], /^Φύλλο\. Τελεία και κόμμα/);
  s.pontiki(120, 100);
  assert.equal(s.tonismos().children[0].attrs.d, T(100, 50, 150, 200));
  assert.deepEqual([s.tonismos().attrs.viewBox, s.tonismos().style.width, s.tonismos().attrs['aria-hidden'], s.skini.children.indexOf(s.tonismos())], ['0 0 420 297', '840px', 'true', 1], 'ακριβώς πάνω στην εικόνα');
  assert.equal(s.leei(), null);
  s.perase(INFO_MS);
  assert.deepEqual(s.leei(), ['Τοίχος δοκιμής', 'τούβλο & κονίαμα', 'Πάχος 250 mm']);
  assert.deepEqual([1, 2].map(() => !!s.symvan(s.doc.body, 'keydown', { key: 'Escape' }).stamatise), [true, false], 'το Esc που έκλεισε κάτι δεν κάνει και άλλη δουλειά');
  assert.deepEqual([s.tonismos(), s.leei()], [null, null]);
  s.pontiki(121, 101); s.perase(60_000);
  assert.equal(s.leei(), null, 'έκλεισε με Esc: δεν ξαναβγαίνει στο ίδιο στοιχείο');
  s.pontiki(30, 215); s.perase(INFO_MS);
  assert.equal(s.leei()[0], 'Πλάκα "δοκιμής"');
  s.symvan(s.doc.documentElement, 'pointerleave');
  for (const [ti, f, xari = 0] of [['σύρσιμο', () => s.pontiki(31, 215, { buttons: 1 })], ['ζουμ ή μετακίνηση', () => s.allaxeStyl(s.img)], ['κενό', () => s.pontiki(400, 10), KLEISIMO_MS], ['έξω από το φύλλο', () => s.symvan(s.doc.body, 'pointermove', { clientX: 5, clientY: 5 }), KLEISIMO_MS],
    ['έξω από το παράθυρο', () => s.symvan(s.doc.documentElement, 'pointerleave')], ['άλλο σχέδιο', () => s.I.fyllo(svg(TOIXOS, PLAKA))]]) {
    s.pontiki(120, 100); s.perase(INFO_MS);
    assert.equal(s.leei()?.[0], 'Τοίχος δοκιμής', ti);
    f(); s.zografise();
    if (xari) { s.perase(xari - 1); assert.equal(s.leei()?.[0], 'Τοίχος δοκιμής', `${ti}: μένει για λίγο`); s.perase(1); }
    assert.deepEqual([s.tonismos(), s.leei()], [null, null], ti);
  }
});

test('σχέδιο: ο δείκτης πάνω στην ετικέτα την κρατά ανοιχτή (WCAG 1.4.13)', t => {
  const s = stiseFyllo(t);
  s.I.fyllo(svg(TOIXOS, PLAKA));
  s.pontiki(120, 100); s.perase(INFO_MS);
  s.doc.body.children.find(e => /lp-ypodeixi/.test(e.className)).r = [354, 318, 200, 60];
  s.symvan(s.skini, 'pointermove', { clientX: 500, clientY: 340 }); s.zografise(); s.perase(60_000);
  assert.equal(s.leei()[0], 'Τοίχος δοκιμής');
  assert.equal(INFO_MS, INFO_MS_KATOPSIS, 'ίδια αναμονή με την κάτοψη, άρα και με το 3D');
});

/** Ετικέτα 150 × 40 που ζει εκεί που την έβαλε η σελίδα, και ο δείκτης σε στάση στο (x, y) του φύλλου. */
function meEtiketa(t, schimata, x, y) {
  const s = stiseFyllo(t);
  s.I.fyllo(svg(...schimata));
  const e = s.etiketa(), px = v => parseFloat(v) || 0;
  e.getBoundingClientRect = () => ({ left: px(e.style.left), top: px(e.style.top), right: px(e.style.left) + 150, bottom: px(e.style.top) + 40, width: 150, height: 40 });
  s.pontiki(x, y); s.perase(INFO_MS);
  const apo = s.se(x, y);
  /** Κίνηση κατά (dx, dy) px, vima px σε κάθε καρέ των 16 ms, με έναν έλεγχο σε κάθε βήμα. */
  return { s, e, apo, pigaine(dx, dy, vima, elegxe = () => {}) {
    const m = Math.hypot(dx, dy), { clientX, clientY } = apo;
    for (let d = 0; d < m;) {
      d = Math.min(m, d + vima);
      apo.clientX = clientX + dx * d / m; apo.clientY = clientY + dy * d / m;
      s.symvan(s.skini, 'pointermove', apo); s.zografise(); s.perase(16);
      elegxe(d);
    }
  } };
}
const STROSEIS = [0, 1, 2, 3, 4].map(i => `<path data-onoma="Στρώση ${i}" data-paxos="20" d="${T(100 + 4 * i, 50, 104 + 4 * i, 200)}"/>`);

for (const [ti, schimata, x, y] of [['μεμβράνη', [MEMVRANI], 150.2, 100], ['στρώσεις 4 mm', STROSEIS, 102, 100], ['μέσα σε τοίχο', [TOIXOS], 125, 100], ['άκρη τοίχου', [TOIXOS], 147.5, 100]]) {
  for (const vima of [1, 5, 10, 16, 24, 40]) test(`σχέδιο: ο δείκτης προλαβαίνει να φτάσει στην ετικέτα (${ti}, ${vima} px ανά καρέ)`, t => {
    const { s, e, apo, pigaine } = meEtiketa(t, schimata, x, y), arxi = s.leei(), r = e.getBoundingClientRect(), d = s.tonismos().children[0].attrs.d;
    assert.ok(arxi);
    pigaine(r.left + 75 - apo.clientX, r.top + 20 - apo.clientY, vima, px => assert.deepEqual([s.leei(), s.tonismos()?.children[0].attrs.d], [arxi, d], `έσβησε στα ${Math.round(px)} px`));
    s.perase(60_000);
    assert.deepEqual(s.leei(), arxi, 'πάνω στην ετικέτα: μένει');
    s.symvan(s.doc.documentElement, 'pointerleave');
    assert.deepEqual([s.leei(), s.tonismos()], [null, null]);
  });
}

test('σχέδιο: η χάρη τελειώνει. Δείκτης που φεύγει ή σταματά αλλού δεν μένει με τονισμό λάθος στοιχείου', t => {
  const { s, pigaine } = meEtiketa(t, STROSEIS, 102, 100), D = () => s.tonismos()?.children[0].attrs.d ?? null, stroma = i => T(100 + 4 * i, 50, 104 + 4 * i, 200);
  assert.deepEqual([s.leei()[0], D()], ['Στρώση 0', stroma(0)]);
  pigaine(16, 0, 16);   // στη στρώση 2, και σταματά εκεί
  assert.deepEqual([s.leei()[0], D()], ['Στρώση 0', stroma(0)], 'ετικέτα και τονισμός μαζί');
  s.perase(KLEISIMO_MS);
  assert.deepEqual([s.leei(), D()], [null, stroma(2)], 'χωρίς νέα κίνηση: το στοιχείο που είναι τώρα κάτω από τον δείκτη');
  s.perase(INFO_MS);
  assert.equal(s.leei()[0], 'Στρώση 2');
  let kleise = null, ms = 0;
  pigaine(-200, 0, 5, () => { ms += 16; if (!s.leei()) kleise ??= ms; });   // απομακρύνεται με συνεχή κίνηση
  assert.ok(kleise > KLEISIMO_MS && kleise <= KLEISIMO_MS + 48, `η κίνηση μακριά δεν παρατείνει τη χάρη: ${kleise} ms`);
});

test('σχέδιο με άγγιγμα: ένα σύντομο χτύπημα δείχνει, το σύρσιμο και το τσίμπημα όχι', t => {
  const s = stiseFyllo(t), xtypa = (x, y, { dx = 0, ms = 90, alla = {} } = {}) => {
    const p = { pointerType: 'touch', pointerId: 1, isPrimary: true, ...s.se(x, y), ...alla };
    s.symvan(s.skini, 'pointerdown', p); s.symvan(s.skini, 'pointerup', { ...p, clientX: p.clientX + dx, timeStamp: ms });
    return s.leei()?.[0] ?? null;
  };
  s.I.fyllo(svg(TOIXOS, MEMVRANI, PLAKA));
  assert.deepEqual([xtypa(120, 100), xtypa(146, 100), xtypa(400, 10)], ['Τοίχος δοκιμής', 'Μεμβράνη δοκιμής', null], 'το δάχτυλο έχει μεγαλύτερη ανοχή, και το κενό κλείνει');
  assert.deepEqual([xtypa(120, 100, { dx: 20 }), xtypa(120, 100, { ms: 900 }), xtypa(120, 100, { alla: { isPrimary: false } })], [null, null, null]);
  xtypa(120, 100);
  s.symvan(s.doc.body, 'pointerdown');
  assert.equal(s.leei(), null, 'άγγιγμα έξω από το φύλλο');
  assert.equal(xtypa(120, 100, { alla: { pointerType: 'pen' } }), 'Τοίχος δοκιμής', 'γραφίδα χωρίς αιώρηση');
  s.symvan(s.doc.documentElement, 'pointerleave', { pointerType: 'pen' }); s.perase(60_000);
  assert.equal(s.leei()?.[0], 'Τοίχος δοκιμής', 'σηκώθηκε από την οθόνη: μένει');
  s.symvan(s.doc.body, 'pointerdown');
  assert.deepEqual([xtypa(120, 100, { alla: { pointerType: 'pen' }, dx: 20 }), xtypa(120, 100, { alla: { pointerType: 'mouse' } })], [null, null], 'σύρσιμο γραφίδας, κλικ ποντικιού');
});

test('σχέδιο με πληκτρολόγιο: τελεία και κόμμα περνούν από όσα φαίνονται, και τα πλήκτρα του προβολέα μένουν δικά του', t => {
  const s = stiseFyllo(t), pata = (key, alla = {}) => { const e = s.symvan(s.skini, 'keydown', { key, ...alla }); return [s.leei()?.[0] ?? null, !!e.stamatise]; };
  assert.deepEqual(pata('.'), [null, false], 'χωρίς φύλλο');
  s.I.fyllo(svg(TOIXOS, MEMVRANI, PLAKA));
  assert.deepEqual([pata('.'), pata('.'), pata('.'), pata('.'), pata(','), pata(',')].map(x => x[0]), ['Τοίχος δοκιμής', 'Μεμβράνη δοκιμής', 'Πλάκα "δοκιμής"', 'Τοίχος δοκιμής', 'Πλάκα "δοκιμής"', 'Μεμβράνη δοκιμής']);
  assert.equal(s.leei().at(-1), '2 από 3');
  assert.equal(s.doc.body.children.find(e => e.className === 'lp-foni').textContent, 'Μεμβράνη δοκιμής. Πάχος 1,5 mm. 2 από 3', 'το ακούει και ο αναγνώστης οθόνης');
  for (const k of ['ArrowLeft', '+', '-', '0', 'f']) assert.equal(pata(k)[1], false, k);
  assert.equal(pata('.', { ctrlKey: true })[1], false);
  s.symvan(s.skini, 'blur');
  assert.equal(s.leei(), null);
  s.skini.r = [100, 100, 900, 250];   // φαίνονται μόνο τα πάνω 125 mm: η πλάκα είναι έξω
  assert.deepEqual([pata('.')[0], s.leei().at(-1)], ['Τοίχος δοκιμής', '1 από 2']);
});

// ---------- στοιχείο που ανοίγει στο 3D ----------
test('στοιχείο με GlobalId ανοίγει στο 3D με κλικ, δάχτυλο και πληκτρολόγιο· χωρίς GlobalId, ή άκυρο, το κλικ λέει ότι λείπει', t => {
  const pige = [], s = stiseFyllo(t, { ergo: 'dokimi', pigaine: (...a) => pige.push(a) }), G = gid(7), href = ftiaxeSyndesmoStoixeiou('dokimi', [G]);
  const me = (x, y, tropos, { dx = 0, perimene = DIPLO_KLIK_MS, ...alla } = {}) => {
    const p = { pointerType: tropos, button: 0, pointerId: 1, isPrimary: true, ...s.se(x, y), ...alla };
    s.symvan(s.skini, 'pointerdown', p); s.symvan(s.skini, 'pointerup', { ...p, clientX: p.clientX + dx, timeStamp: 90 });
    if (perimene) s.perase(perimene);
    return pige.splice(0);
  };
  s.I.fyllo(svg(TOIXOS.replace('<path ', `<path data-ifc="${G}" `), MEMVRANI, PLAKA.replace(/data-ifc="[^"]*"/, 'data-ifc="οχι-guid" data-xoris3d="λόγος δοκιμής"')));
  assert.match(s.skini.attrs['aria-label'], /Enter: το στοιχείο στο 3D/);
  s.pontiki(120, 100); s.perase(INFO_MS);
  assert.deepEqual([s.skini.attrs['data-sto3d'], s.leei().at(-1)], ['', 'Κλικ: δείξ’ το στο 3D']);
  assert.deepEqual(me(120, 100, 'mouse'), [[href, false]]);
  assert.deepEqual(me(120, 100, 'mouse', { ctrlKey: true, perimene: 0 }), [[href, true]], 'Ctrl: νέα καρτέλα, αμέσως');
  assert.deepEqual([me(120, 100, 'mouse', { perimene: DIPLO_KLIK_MS - 1 }), me(120, 100, 'mouse', { perimene: 0, button: 2 })], [[], []]);
  s.perase(60_000);
  assert.deepEqual(pige, [], 'νέο πάτημα μέσα στον χρόνο του διπλού κλικ ακυρώνει το απλό');
  for (const _ of [1, 2]) me(120, 100, 'mouse', { perimene: 0 });
  s.symvan(s.skini, 'dblclick', { timeStamp: 95 }); s.perase(60_000);
  me(120, 100, 'mouse', { perimene: 0 }); s.perase(60_000);
  assert.deepEqual(pige, [], 'διπλό κλικ, και τρίτο αμέσως μετά: μένει στο φύλλο');
  me(120, 100, 'mouse', { perimene: 0 }); s.symvan(s.doc.body, 'keydown', { key: 'Escape' }); s.perase(60_000);
  assert.deepEqual(pige, [], 'Esc: μένει στο φύλλο');
  const pig = { pointerType: 'mouse', button: 0, pointerId: 1, isPrimary: true, ...s.se(120, 100) };
  s.symvan(s.skini, 'pointerdown', pig); s.symvan(s.skini, 'pointermove', { ...pig, buttons: 1, clientX: pig.clientX + 60 }); s.symvan(s.skini, 'pointerup', { ...pig, timeStamp: 90 }); s.perase(60_000);
  assert.deepEqual(pige, [], 'σύρσιμο που γύρισε στην αρχή του');
  assert.deepEqual([me(120, 100, 'mouse', { dx: 20 }), me(120, 100, 'mouse', { button: 2 }), me(400, 10, 'mouse')], [[], [], []], 'σύρσιμο, δεξί κλικ, κενό');
  s.pontiki(30, 215); s.perase(KLEISIMO_MS); s.perase(INFO_MS);
  assert.deepEqual([s.skini.attrs['data-sto3d'], s.leei().some(x => /3D/.test(x))], [undefined, false], 'το πέρασμα μόνο του δεν το γράφει');
  const LEIPEI = 'Αυτό το κομμάτι δεν υπάρχει ακόμη στο 3D: λόγος δοκιμής';
  assert.deepEqual([me(30, 215, 'mouse', { perimene: 0 }), s.leei().at(-1)], [[], LEIPEI], 'το κλικ απαντά αμέσως');
  s.perase(60_000);
  assert.equal(s.leei().at(-1), LEIPEI, 'μένει όσο ο δείκτης είναι πάνω στο κομμάτι');

  s.symvan(s.doc.documentElement, 'pointerleave');
  assert.deepEqual([me(120, 100, 'touch'), s.leei().at(-1)], [[], 'Πάτα ξανά: δείξ’ το στο 3D'], 'το πρώτο χτύπημα λέει τι είναι');
  assert.deepEqual(me(120, 100, 'touch'), [[href, false]]);
  assert.deepEqual([me(30, 215, 'touch'), s.leei().at(-1), me(30, 215, 'touch')], [[], LEIPEI, []]);

  s.symvan(s.doc.body, 'pointerdown');
  const pata = key => { const e = s.symvan(s.skini, 'keydown', { key }); return [!!e.stamatise, pige.splice(0)]; };
  assert.deepEqual(pata('Enter'), [false, []], 'χωρίς επιλεγμένο στοιχείο το Enter δεν κάνει τίποτα');
  pata('.');
  assert.ok(s.leei().includes('Enter: δείξ’ το στο 3D'));
  assert.deepEqual(pata('Enter'), [true, [[href, false]]]);
  pata('.');
  assert.deepEqual([pata('Enter'), s.leei().at(-1)], [[true, []], 'Αυτό το κομμάτι δεν υπάρχει ακόμη στο 3D'], 'η μεμβράνη δεν έχει GlobalId, ούτε γραμμένο λόγο');
  assert.match(s.doc.body.children.find(e => /lp-foni/.test(e.className)).textContent, /δεν υπάρχει ακόμη στο 3D/, 'το ακούει και ο αναγνώστης οθόνης');
});

test('κομμάτι με θέση στον χώρο: ο σύνδεσμος την κουβαλά· άκυρη θέση, ή θέση χωρίς GlobalId, δεν αλλάζει τίποτα', t => {
  const pige = [], s = stiseFyllo(t, { ergo: 'dokimi', pigaine: h => pige.push(h) }), G = gid(7), href = ftiaxeSyndesmoStoixeiou('dokimi', [G]);
  const klik = gnorismata => {
    s.I.fyllo(null);
    s.I.fyllo(svg(TOIXOS.replace('<path ', `<path ${gnorismata} `)));
    const p = { pointerType: 'mouse', button: 0, pointerId: 1, isPrimary: true, ...s.se(120, 100) };
    s.symvan(s.skini, 'pointerdown', p); s.symvan(s.skini, 'pointerup', { ...p, timeStamp: 90 }); s.perase(DIPLO_KLIK_MS);
    return pige.splice(0);
  };
  assert.deepEqual(klik(`data-ifc="${G}" data-thesi3d="1.2 3.4 0 1.5 4.4 0.17"`), [`${href}&kouti=1.2,3.4,0,1.5,4.4,0.17`]);
  assert.deepEqual(klik(`data-ifc="${G}" data-thesi3d="1 2 3"`), [`${href}&kouti=1,2,3,1,2,3`], 'σημείο');
  assert.deepEqual(klik(`data-ifc="${G}" data-thesi3d="1 2"`), [href]);
  assert.deepEqual(klik('data-thesi3d="1 2 3"'), []);
});

test('χωρίς δοσμένη ενέργεια ο σύνδεσμος ανοίγει στον ίδιο τον browser', t => {
  const s = stiseFyllo(t, { ergo: 'dokimi' }), pige = [], G = gid(7), win = s.doc.defaultView;
  Object.assign(win, { location: { assign: h => pige.push(['edo', h]) }, open: (...a) => pige.push(['nea', ...a]) });
  s.I.fyllo(svg(TOIXOS.replace('<path ', `<path data-ifc="${G}" `)));
  for (const ctrlKey of [false, true]) {
    const p = { pointerType: 'mouse', button: 0, pointerId: 1, isPrimary: true, ctrlKey, ...s.se(120, 100) };
    s.symvan(s.skini, 'pointerdown', p); s.symvan(s.skini, 'pointerup', { ...p, timeStamp: 90 }); s.perase(DIPLO_KLIK_MS);
  }
  const href = ftiaxeSyndesmoStoixeiou('dokimi', [G]);
  assert.deepEqual(pige, [['edo', href], ['nea', href, '_blank', 'noopener']]);
});

test('χωρίς έργο δεν υπάρχει σύνδεσμος: το φύλλο δείχνει μόνο ονόματα', t => {
  const s = stiseFyllo(t);
  s.I.fyllo(svg(TOIXOS.replace('<path ', `<path data-ifc="${gid(7)}" `)));
  s.pontiki(120, 100); s.perase(INFO_MS);
  assert.deepEqual([s.skini.attrs['data-sto3d'], s.leei().some(x => /3D/.test(x))], [undefined, false]);
});

// ---------- σελίδα ----------
test('σελίδα: το φύλλο μένει <img>, και τίποτα από αυτά δεν τυπώνεται', () => {
  const den = (arxeio, klaseis) => {
    const l = [...ana(arxeio).matchAll(/@media print\{((?:[^{}]*\{[^{}]*\})*)\}/g)].map(m => m[1]).filter(k => k.includes(klaseis[0]));
    assert.ok(l.length === 1 && /display:none!important/.test(l[0]) && klaseis.every(k => l[0].includes(k)), `${arxeio}: ${klaseis}`);
  };
  den('public/leptomereies.css', ['.lp-parathyro']);
  den('public/sxedia.css', ['.lp-tonismos', '.lp-ypodeixi', '.lp-foni']);
  const css = ana('public/leptomereies.css'), kanonas = k => css.split('\n').find(g => g.startsWith(`${k}{`));
  assert.match(css, /@media \(hover:none\),\(any-pointer:coarse\)\{\.lp-info\{display:inline-flex\}\}/, 'και σε φορητό με ποντίκι και οθόνη αφής');
  assert.match(kanonas('.lp-info'), /position:relative/, 'το κρυφό κείμενο του κουμπιού μένει μέσα του, αλλιώς μεγαλώνει τη σελίδα');
  assert.match(kanonas('.lp-parathyro'), /max-height:calc\(100dvh - var\(--kelyfos-ypsos\) - 8px\);overflow:auto/, 'μεγάλο παράθυρο κυλά, δεν κόβεται');
});

test('«Σχέδια άδειας» και «Λεπτομέρειες»: ένας μηχανισμός, που τον συνδέει ο κοινός φορτωτής, με τη μορφή του στο κοινό CSS', () => {
  const fortotis = ana('public/sxedia-fortotis.js');
  assert.equal(fortotis.match(/pliroforiesFyllou\(\$\('skini'\), \$\('fyllo'\), \{ ergo \}\)/g)?.length, 1);
  assert.doesNotMatch(fortotis, /SELIDA\.plirofories/, 'καμία σελίδα δεν τον ανάβει ή τον σβήνει μόνη της');
  for (const S of [SELIDA_ADEIAS, SELIDA_LEPTOMEREION]) assert.equal('plirofories' in S, false, S.kleidi);
  for (const [selida, css] of [['sxedia', ana('public/sxedia.css')], ['leptomereies', ana('public/leptomereies.css')]]) {
    const html = ana(`public/${selida}.html`);
    assert.match(html, /<script type="module" src="sxedia-fortotis\.js">/);
    assert.match(html, /<link rel="stylesheet" href="sxedia\.css">/);
    for (const k of ['.lp-tonismos{', '.lp-ypodeixi{', '.lp-foni{', '#skini[data-sto3d]']) assert.equal(css.includes(k), selida === 'sxedia', `${selida}: ${k}`);
  }
});
