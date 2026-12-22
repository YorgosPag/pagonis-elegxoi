// ΚΑΤ-ΔΙΑΧ-01 (#330): διαχωριστής κάτοψης / 3D (diaxoristis.js) — όρια, θέση → λόγος, πλήκτρα, αποθήκευση, ένα καρέ ανά rAF,
// διπλό κλικ = 50/50, ARIA. Ψεύτικο DOM (EventTarget της node), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  periorise, apoThesi, apoPliktro, diavase, apothikeyse, aria, syndeseDiaxoristi, CSS,
  KLEIDI, ELAXISTO, MEGISTO, ARXIKO, METAVLITI,
} from '../../public/v3/diaxoristis.js';

const ORTHO = (left, right) => ({ left, right, width: right - left, top: 0, bottom: 100 });

test('periorise: όρια 20–80%, μη αριθμός = 50%', () => {
  assert.equal(periorise(0.5), 0.5);
  assert.equal(periorise(0), ELAXISTO);
  assert.equal(periorise(1), MEGISTO);
  assert.equal(periorise(-3), 0.2);
  assert.equal(periorise('0.3'), 0.3);
  assert.equal(periorise(NaN), ARXIKO);
  assert.equal(periorise(undefined), ARXIKO);
  assert.equal(periorise(Infinity), ARXIKO);
});

test('apoThesi: ο δείκτης στη μέση του κενού = ίσο μοίρασμα· τα κενά δεν μετράνε', () => {
  // κάτοψη 100..500, λαβή + κενά 500..510, 3D 510..910 → διαθέσιμο 800
  const a = ORTHO(100, 500), d = ORTHO(510, 910);
  assert.equal(apoThesi(505, a, d), 0.5);
  assert.equal(apoThesi(345, a, d), 0.3, '(345 − 100 − 5) / 800');
  assert.equal(apoThesi(0, a, d), ELAXISTO, 'έξω αριστερά → ελάχιστο');
  assert.equal(apoThesi(5000, a, d), MEGISTO);
  assert.equal(apoThesi(10, ORTHO(10, 10), ORTHO(10, 10)), ARXIKO, 'μηδενικό πλάτος (κρυφό πάνελ)');
});

test('apoPliktro: βέλη ±5%, Home / End, Enter = 50%, άσχετο πλήκτρο = null', () => {
  assert.equal(apoPliktro(0.5, 'ArrowRight'), 0.55);
  assert.equal(apoPliktro(0.5, 'ArrowUp'), 0.55);
  assert.equal(apoPliktro(0.5, 'ArrowLeft'), 0.45);
  assert.equal(apoPliktro(0.5, 'ArrowDown'), 0.45);
  assert.equal(apoPliktro(0.78, 'ArrowRight'), MEGISTO, 'δεν ξεπερνά το όριο');
  assert.equal(apoPliktro(0.22, 'ArrowLeft'), ELAXISTO);
  assert.equal(apoPliktro(0.5, 'Home'), ELAXISTO);
  assert.equal(apoPliktro(0.5, 'End'), MEGISTO);
  assert.equal(apoPliktro(0.3, 'Enter'), ARXIKO);
  assert.equal(apoPliktro(0.5, 'a'), null);
  assert.equal(apoPliktro(0.5, 'Tab'), null);
});

const Mnimi = (arxiko = {}) => {
  const m = new Map(Object.entries(arxiko));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m };
};

test('diavase / apothikeyse: τιμή, χαλασμένη τιμή, χωρίς αποθήκη, αποθήκη που πετά σφάλμα', () => {
  const s = Mnimi();
  assert.equal(diavase(s), ARXIKO);
  apothikeyse(s, 0.3);
  assert.equal(s.m.get(KLEIDI), '0.3');
  assert.equal(diavase(s), 0.3);
  apothikeyse(s, 7);
  assert.equal(diavase(s), MEGISTO, 'αποθηκεύεται μέσα στα όρια');
  assert.equal(diavase(Mnimi({ [KLEIDI]: 'σκουπίδι' })), ARXIKO);
  assert.equal(diavase(Mnimi({ [KLEIDI]: '0.01' })), ELAXISTO);
  assert.equal(diavase(null), ARXIKO);
  const kakia = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceeded'); } };
  assert.equal(diavase(kakia), ARXIKO);
  assert.doesNotThrow(() => apothikeyse(kakia, 0.4));
  assert.equal(aria(0.333), 33);
});

test('CSS: μόνο στο .prov-dipla και σε φαρδιά οθόνη· η λαβή αλλού κρυφή', () => {
  assert.match(CSS, /^\.diax\{display:none\}/);
  const mesa = CSS.slice(CSS.indexOf('@media (min-width:981px){'));
  for (const kanonas of mesa.split('\n').filter(l => l.includes('{') && !l.startsWith('@media') && !l.startsWith('body'))) {
    assert.match(kanonas, /^\.prov-dipla /, kanonas);
  }
  assert.ok(CSS.includes(`var(${METAVLITI},0.5)`));
  assert.ok(CSS.includes('cursor:col-resize') && CSS.includes('touch-action:none'));
});

// --- ψεύτικο DOM
class Lista { constructor() { this.s = new Set(); } add(c) { this.s.add(c); } remove(c) { this.s.delete(c); } contains(c) { return this.s.has(c); } }
class Stoixeio extends EventTarget {
  constructor(doc, tag) {
    super();
    this.ownerDocument = doc; this.tagName = tag; this.attrs = {}; this.classList = new Lista(); this.title = '';
    this.paidia = []; this.goneas = null; this.rect = ORTHO(0, 0); this.capture = null;
    const props = new Map();
    this.style = { setProperty: (k, v) => props.set(k, v), removeProperty: k => props.delete(k), getPropertyValue: k => props.get(k) ?? '', props };
  }
  set className(c) { for (const x of c.split(/\s+/).filter(Boolean)) this.classList.add(x); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  insertBefore(n, ref) { const i = this.paidia.indexOf(ref); this.paidia.splice(i < 0 ? this.paidia.length : i, 0, n); n.goneas = this; }
  append(n) { this.insertBefore(n, null); }
  remove() { if (this.goneas) { this.goneas.paidia.splice(this.goneas.paidia.indexOf(this), 1); this.goneas = null; } }
  getBoundingClientRect() { return this.rect; }
  setPointerCapture(id) { this.capture = id; }
  releasePointerCapture() { this.capture = null; }
}
function selida({ apothiki = Mnimi(), energo = () => true } = {}) {
  const doc = { createElement: t => new Stoixeio(doc, t) };
  doc.body = new Stoixeio(doc, 'body');
  const pw = new Stoixeio(doc, 'div'), aristero = new Stoixeio(doc, 'div'), dexi = new Stoixeio(doc, 'div');
  pw.append(aristero); pw.append(dexi);
  aristero.rect = ORTHO(100, 500); dexi.rect = ORTHO(510, 910);
  const kares = [], klisi = [];
  const raf = f => { kares.push(f); return kares.length; };
  const trexeKare = () => { const k = kares.splice(0); k.forEach(f => f()); return k.length; };
  const d = syndeseDiaxoristi(pw, aristero, dexi, { apothiki, energo, raf, megethos: r => klisi.push(r) });
  return { doc, pw, aristero, dexi, d, apothiki, trexeKare, kares, megethos: klisi };
}
const gegonos = (typos, p = {}) => Object.assign(new Event(typos, { cancelable: true }), p);

test('syndeseDiaxoristi: λαβή ανάμεσα στα πάνελ, ARIA, αρχικός λόγος από την αποθήκη', () => {
  const { pw, aristero, dexi, d } = selida({ apothiki: Mnimi({ [KLEIDI]: '0.35' }) });
  assert.deepEqual(pw.paidia, [aristero, d.lavi, dexi]);
  const L = d.lavi;
  assert.ok(L.classList.contains('diax'));
  assert.equal(L.getAttribute('role'), 'separator');
  assert.equal(L.getAttribute('aria-orientation'), 'vertical');
  assert.equal(L.getAttribute('tabindex'), '0');
  assert.equal(L.getAttribute('aria-valuemin'), '20');
  assert.equal(L.getAttribute('aria-valuemax'), '80');
  assert.equal(L.getAttribute('aria-valuenow'), '35');
  assert.match(L.getAttribute('aria-valuetext'), /Κάτοψη 35% · 3D 65%/);
  assert.equal(pw.style.getPropertyValue(METAVLITI), '0.35');
  assert.equal(d.timi(), 0.35);
});

test('σύρσιμο: πολλές κινήσεις → ένα καρέ, ένα megethos· αποθήκευση στο άφημα', () => {
  const { pw, d, trexeKare, kares, megethos, apothiki, doc } = selida();
  const L = d.lavi;
  const k = gegonos('pointerdown', { pointerId: 7, button: 0, clientX: 505 });
  L.dispatchEvent(k);
  assert.ok(k.defaultPrevented);
  assert.equal(L.capture, 7);
  assert.ok(doc.body.classList.contains('diax-syrsimo') && L.classList.contains('syrsimo'));
  for (const x of [300, 320, 345]) L.dispatchEvent(gegonos('pointermove', { pointerId: 7, clientX: x }));
  L.dispatchEvent(gegonos('pointermove', { pointerId: 99, clientX: 800 }));   // άλλος δείκτης (δεύτερο δάχτυλο): αγνοείται
  assert.equal(kares.length, 1, 'ένα rAF για όλες τις κινήσεις');
  assert.equal(d.timi(), 0.5, 'καμία αλλαγή πριν από το καρέ');
  assert.equal(trexeKare(), 1);
  assert.equal(d.timi(), 0.3);
  assert.equal(pw.style.getPropertyValue(METAVLITI), '0.3');
  assert.deepEqual(megethos, [0.3]);
  assert.equal(apothiki.getItem(KLEIDI), null, 'όχι αποθήκευση σε κάθε κίνηση');
  L.dispatchEvent(gegonos('pointerup', { pointerId: 7 }));
  assert.equal(apothiki.getItem(KLEIDI), '0.3');
  assert.equal(L.capture, null);
  assert.ok(!doc.body.classList.contains('diax-syrsimo') && !L.classList.contains('syrsimo'));
  L.dispatchEvent(gegonos('pointermove', { pointerId: 7, clientX: 700 }));
  assert.equal(kares.length, 0, 'μετά το άφημα η κίνηση δεν κάνει τίποτα');
});

test('άφημα πριν από το καρέ: αποθηκεύεται η τελευταία θέση· δεξί κλικ δεν ξεκινά σύρσιμο', () => {
  const { d, trexeKare, apothiki } = selida();
  const L = d.lavi;
  L.dispatchEvent(gegonos('pointerdown', { pointerId: 1, button: 2, clientX: 505 }));
  L.dispatchEvent(gegonos('pointermove', { pointerId: 1, clientX: 345 }));
  assert.equal(trexeKare(), 0);
  L.dispatchEvent(gegonos('pointerdown', { pointerId: 1, button: 0, clientX: 505 }));
  L.dispatchEvent(gegonos('pointermove', { pointerId: 1, clientX: 585 }));
  L.dispatchEvent(gegonos('pointercancel', { pointerId: 1 }));
  assert.equal(apothiki.getItem(KLEIDI), '0.6');
  trexeKare();
  assert.equal(d.timi(), 0.6);
});

test('πλήκτρα: βέλη ±5% με αποθήκευση, άσχετο πλήκτρο αφήνεται στη σελίδα', () => {
  const { d, trexeKare, apothiki, megethos } = selida();
  const L = d.lavi;
  const e = gegonos('keydown', { key: 'ArrowRight' });
  L.dispatchEvent(e);
  assert.ok(e.defaultPrevented);
  trexeKare();
  assert.equal(d.timi(), 0.55);
  assert.equal(L.getAttribute('aria-valuenow'), '55');
  assert.equal(apothiki.getItem(KLEIDI), '0.55');
  L.dispatchEvent(gegonos('keydown', { key: 'ArrowRight' }));
  L.dispatchEvent(gegonos('keydown', { key: 'ArrowRight' }));
  trexeKare();
  assert.equal(d.timi(), 0.65, 'δύο πατήματα στο ίδιο καρέ μετράνε και τα δύο');
  L.dispatchEvent(gegonos('keydown', { key: 'Home' })); trexeKare();
  assert.equal(d.timi(), ELAXISTO);
  const t = gegonos('keydown', { key: 'Tab' });
  L.dispatchEvent(t);
  assert.ok(!t.defaultPrevented);
  assert.deepEqual(megethos, [0.55, 0.65, 0.2]);
});

test('διπλό κλικ = 50/50 και αποθήκευση', () => {
  const { d, trexeKare, apothiki } = selida({ apothiki: Mnimi({ [KLEIDI]: '0.7' }) });
  d.lavi.dispatchEvent(gegonos('dblclick'));
  trexeKare();
  assert.equal(d.timi(), ARXIKO);
  assert.equal(apothiki.getItem(KLEIDI), '0.5');
});

test('εκτός «Κάτοψη + 3D»: σύρσιμο, πλήκτρα και διπλό κλικ δεν κάνουν τίποτα', () => {
  let dipla = false;
  const { d, kares, apothiki } = selida({ energo: () => dipla });
  const L = d.lavi;
  L.dispatchEvent(gegonos('pointerdown', { pointerId: 1, button: 0, clientX: 505 }));
  L.dispatchEvent(gegonos('pointermove', { pointerId: 1, clientX: 345 }));
  const k = gegonos('keydown', { key: 'ArrowLeft' });
  L.dispatchEvent(k);
  L.dispatchEvent(gegonos('dblclick'));
  assert.equal(kares.length, 0);
  assert.ok(!k.defaultPrevented);
  assert.equal(apothiki.getItem(KLEIDI), null);
  dipla = true;
  L.dispatchEvent(gegonos('keydown', { key: 'ArrowLeft' }));
  assert.equal(kares.length, 1);
});

test('orise / katastrofi: εξωτερική τιμή, καθάρισμα λαβής και μεταβλητής', () => {
  const { pw, d, trexeKare, apothiki } = selida();
  d.orise(0.9); trexeKare();
  assert.equal(d.timi(), MEGISTO);
  assert.equal(apothiki.getItem(KLEIDI), '0.8');
  const L = d.lavi;
  d.katastrofi();
  assert.ok(!pw.paidia.includes(L));
  assert.equal(pw.style.getPropertyValue(METAVLITI), '');
  L.dispatchEvent(gegonos('keydown', { key: 'ArrowLeft' }));
  assert.equal(trexeKare(), 0, 'χωρίς ακροατές μετά την καταστροφή');
});

test('σφάλμα στο megethos δεν σταματά τον διαχωριστή', () => {
  const doc = { createElement: t => new Stoixeio(doc, t) };
  doc.body = new Stoixeio(doc, 'body');
  const pw = new Stoixeio(doc, 'div'), a = new Stoixeio(doc, 'div'), b = new Stoixeio(doc, 'div');
  pw.append(a); pw.append(b);
  const kares = [];
  const errLog = console.error; console.error = () => {};
  try {
    const d = syndeseDiaxoristi(pw, a, b, { apothiki: null, raf: f => kares.push(f), megethos: () => { throw new Error('χωρίς 3D'); } });
    d.orise(0.4); kares.splice(0).forEach(f => f());
    assert.equal(d.timi(), 0.4);
    d.orise(0.6); kares.splice(0).forEach(f => f());
    assert.equal(d.timi(), 0.6);
  } finally { console.error = errLog; }
});
