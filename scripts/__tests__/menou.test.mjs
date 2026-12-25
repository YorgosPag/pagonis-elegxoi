// #112 (απόφαση Γιώργου 21/12): κοινό μενού .k-menou — WAI-ARIA Menu Button, τυλίγει την υπάρχουσα ομάδα κουμπιών της σελίδας.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { epomenos, keimenoEpilogis, menou } from '../../public/menou.js';

// --- ψεύτικο DOM (EventTarget της node, με φούσκωμα στους γονείς)
class Stoixeio extends EventTarget {
  constructor(doc, tag) {
    super();
    Object.assign(this, { ownerDocument: doc, tagName: tag.toUpperCase(), paidia: [], attrs: {}, parentElement: null, hidden: false, id: '', disabled: false, tabIndex: 0, _keimeno: '' });
    const self = this;
    this.classList = { add: (...k) => { self.className = [...new Set([...(self.className || '').split(' ').filter(Boolean), ...k])].join(' '); } };
  }
  set textContent(v) { this.paidia = []; this._keimeno = String(v); }
  get textContent() { return this._keimeno + this.paidia.map(p => p.textContent).join(''); }
  append(...c) { for (const x of c) { x.parentElement = this; this.paidia.push(x); } }
  remove() { if (this.parentElement) this.parentElement.paidia = this.parentElement.paidia.filter(c => c !== this); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  ola() { return [this, ...this.paidia.flatMap(p => p.ola())]; }
  querySelectorAll(s) { const tags = s.split(',').map(x => x.trim()); return this.ola().slice(1).filter(e => tags.some(t => t === e.tagName.toLowerCase() || (t.startsWith('.') && (e.className || '').split(' ').includes(t.slice(1))))); }
  contains(e) { for (let x = e; x; x = x.parentElement) if (x === this) return true; return false; }
  closest(s) { for (let x = this; x; x = x.parentElement) if (x.tagName.toLowerCase() === s) return x; return null; }
  cloneNode() { const k = new Stoixeio(this.ownerDocument, this.tagName); k._keimeno = this._keimeno; k.className = this.className; k.attrs = { ...this.attrs }; k.append(...this.paidia.map(p => p.cloneNode())); return k; }
  focus() { this.ownerDocument.activeElement = this; }
  dispatchEvent(e) {
    // φούσκωμα: ο στόχος και μετά οι γονείς, και στο τέλος το έγγραφο
    if (!e._stoxos) Object.defineProperty(e, 'target', { value: this }), (e._stoxos = true);
    const r = super.dispatchEvent(e);
    if (this.parentElement) this.parentElement.dispatchEvent(e); else this.ownerDocument.dispatchEvent(e);
    return r;
  }
}
function neoEggrafo() {
  const doc = new EventTarget();
  doc.activeElement = null;
  doc.createElement = t => new Stoixeio(doc, t);
  doc.defaultView = {};
  return doc;
}
const ev = (typos, pedia = {}) => Object.assign(new Event(typos, { cancelable: true }), pedia);
const tick = () => new Promise(r => setTimeout(r, 0));

function stise({ pedia = false } = {}) {
  const doc = neoEggrafo(), riza = doc.createElement('div'), koumpi = doc.createElement('button'), lista = doc.createElement('div');
  lista.id = 'v3emf';
  const epiloges = [['skiasi', 'Σκίαση', true], ['grammes', 'Γραμμές', false], ['xray', 'X-ray', false], ['syrma', 'Σύρμα', false]].map(([k, t, nai]) => {
    const b = doc.createElement('button'); b.dataset = { e: k }; b.textContent = t; b.setAttribute('aria-pressed', String(nai)); return b;
  });
  epiloges[2].disabled = true;
  lista.append(...epiloges);
  const exo = doc.createElement('p');
  riza.append(koumpi, lista, exo);
  // ο χειρισμός της σελίδας (όπως στο index.html): click στην ομάδα → aria-pressed
  let epilogi = null;
  lista.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; epilogi = b.dataset.e; for (const x of epiloges) x.setAttribute('aria-pressed', String(x === b)); });
  const m = menou(koumpi, lista, { etiketa: 'Εμφάνιση', pedia });
  return { doc, koumpi, lista, epiloges, exo, m, epilogi: () => epilogi };
}

test('epomenos: κυκλικά με βελάκια, Home / End, πηδά τα ανενεργά· άλλο πλήκτρο ⇒ null', () => {
  const e = [true, true, false, true];
  assert.equal(epomenos('ArrowDown', 0, e), 1);
  assert.equal(epomenos('ArrowDown', 1, e), 3, 'πηδά το ανενεργό');
  assert.equal(epomenos('ArrowDown', 3, e), 0, 'κυκλικά');
  assert.equal(epomenos('ArrowUp', 0, e), 3);
  assert.equal(epomenos('ArrowUp', -1, e), 3, 'χωρίς εστίαση: από το τέλος');
  assert.equal(epomenos('ArrowDown', -1, e), 0);
  assert.equal(epomenos('Home', 2, e), 0);
  assert.equal(epomenos('End', 0, e), 3);
  assert.equal(epomenos('End', 0, [true, false]), 0);
  assert.equal(epomenos('x', 0, e), null);
  assert.equal(epomenos('ArrowDown', 0, [false, false]), null);
  assert.equal(epomenos('ArrowDown', 0, []), null);
});

test('keimenoEpilogis: χωρίς <kbd> και κουκκίδες κατάστασης', () => {
  const doc = neoEggrafo(), b = doc.createElement('button'), k = doc.createElement('kbd'), d = doc.createElement('span');
  b.textContent = ' 1ος  '; k.textContent = '1'; d.className = 'dot'; d.textContent = '!';
  b.append(k, d);
  assert.equal(keimenoEpilogis(b), '1ος');
  assert.equal(b.textContent, ' 1ος  1!', 'το πρωτότυπο δεν αλλάζει');
  assert.equal(keimenoEpilogis(null), '');
});

test('ARIA: κουμπί aria-haspopup=menu / aria-expanded / aria-controls· λίστα role=menu, επιλογές menuitemradio + aria-checked', () => {
  const { koumpi, lista, epiloges } = stise();
  assert.equal(koumpi.getAttribute('aria-haspopup'), 'menu');
  assert.equal(koumpi.getAttribute('aria-expanded'), 'false');
  assert.equal(koumpi.getAttribute('aria-controls'), 'v3emf', 'κρατά το id της σελίδας');
  assert.equal(lista.getAttribute('role'), 'menu');
  assert.equal(lista.hidden, true);
  assert.deepEqual(epiloges.map(b => [b.getAttribute('role'), b.getAttribute('aria-checked'), b.tabIndex]),
    [['menuitemradio', 'true', -1], ['menuitemradio', 'false', -1], ['menuitemradio', 'false', -1], ['menuitemradio', 'false', -1]]);
  assert.equal(koumpi.textContent, 'Εμφάνιση: Σκίαση▾');
  assert.match(koumpi.className, /k-menou-koumpi/);
  assert.match(lista.className, /k-menou-lista/);
});

test('ποντίκι: κλικ ανοίγει / κλείνει· επιλογή ⇒ ο χειρισμός της σελίδας, νέα ετικέτα, κλείσιμο, εστίαση πίσω στο κουμπί', async () => {
  const { doc, koumpi, lista, epiloges, m, epilogi } = stise();
  koumpi.dispatchEvent(ev('click'));
  assert.equal(lista.hidden, false);
  assert.equal(koumpi.getAttribute('aria-expanded'), 'true');
  koumpi.dispatchEvent(ev('click'));
  assert.equal(m.anoixto(), false);
  koumpi.dispatchEvent(ev('click'));
  epiloges[1].dispatchEvent(ev('click'));
  await tick();
  assert.equal(epilogi(), 'grammes');
  assert.equal(koumpi.textContent, 'Εμφάνιση: Γραμμές▾');
  assert.deepEqual(epiloges.map(b => b.getAttribute('aria-checked')), ['false', 'true', 'false', 'false']);
  assert.equal(lista.hidden, true);
  assert.equal(doc.activeElement, koumpi);
});

test('πληκτρολόγιο: ↓ ανοίγει στην επιλεγμένη· ↓↑ (πηδά τα ανενεργά)· Enter επιλέγει· Esc κλείνει και επιστρέφει· Tab κλείνει', async () => {
  const { doc, koumpi, lista, epiloges, epilogi } = stise();
  koumpi.dispatchEvent(ev('keydown', { key: 'ArrowDown' }));
  assert.equal(lista.hidden, false);
  assert.equal(doc.activeElement, epiloges[0], 'εστίαση στην επιλεγμένη');
  const pata = k => { const e = ev('keydown', { key: k }); doc.activeElement.dispatchEvent(e); return e; };
  assert.equal(pata('ArrowDown').defaultPrevented, true);
  assert.equal(doc.activeElement, epiloges[1]);
  pata('ArrowDown');
  assert.equal(doc.activeElement, epiloges[3], 'το X-ray είναι ανενεργό');
  pata('ArrowDown');
  assert.equal(doc.activeElement, epiloges[0], 'κυκλικά');
  pata('End');
  assert.equal(doc.activeElement, epiloges[3]);
  // Enter σε <button> = click (ο browser)· εδώ το κάνουμε ρητά
  doc.activeElement.dispatchEvent(ev('click'));
  await tick();
  assert.equal(epilogi(), 'syrma');
  assert.equal(lista.hidden, true);
  assert.equal(doc.activeElement, koumpi);
  koumpi.dispatchEvent(ev('keydown', { key: 'Enter' }));
  assert.equal(lista.hidden, false);
  assert.equal(doc.activeElement, epiloges[3]);
  pata('Escape');
  assert.equal(lista.hidden, true);
  assert.equal(doc.activeElement, koumpi);
  koumpi.dispatchEvent(ev('keydown', { key: 'ArrowUp' }));
  pata('Tab');
  assert.equal(lista.hidden, true, 'Tab: κλείνει, η εστίαση πάει κανονικά παρακάτω');
});

test('Esc στο κουμπί του μενού: ανοιχτό ⇒ κλείνει μόνο το μενού και το συμβάν σταματά εκεί· κλειστό ⇒ περνά στον γονέα', () => {
  const { doc, koumpi, lista } = stise();
  koumpi.dispatchEvent(ev('click'));
  assert.equal(lista.hidden, false);
  let stamatise = false;
  const e = ev('keydown', { key: 'Escape', stopPropagation() { stamatise = true; } });
  koumpi.dispatchEvent(e);
  assert.equal(lista.hidden, true);
  assert.equal(doc.activeElement, koumpi);
  assert.deepEqual([e.defaultPrevented, stamatise], [true, true], 'ο γονέας («⋯» του κινητού) δεν κλείνει με το ίδιο Esc');
  stamatise = false;
  const e2 = ev('keydown', { key: 'Escape', stopPropagation() { stamatise = true; } });
  koumpi.dispatchEvent(e2);
  assert.deepEqual([e2.defaultPrevented, stamatise], [false, false], 'κλειστό μενού: το Esc περνά όπως πριν');
});

test('κλικ έξω κλείνει· ένα ανοιχτό μενού τη φορά στο ίδιο έγγραφο', () => {
  const { doc, koumpi, lista, exo } = stise();
  koumpi.dispatchEvent(ev('click'));
  exo.dispatchEvent(ev('click'));
  assert.equal(lista.hidden, true);
  const k2 = doc.createElement('button'), l2 = doc.createElement('div'), b2 = doc.createElement('button');
  b2.setAttribute('aria-pressed', 'true'); b2.textContent = 'Ως εδώ'; l2.append(b2);
  const r = doc.createElement('div'); r.append(k2, l2);
  menou(k2, l2, { etiketa: 'Όροφοι' });
  koumpi.dispatchEvent(ev('click'));
  k2.dispatchEvent(ev('keydown', { key: 'ArrowDown' }));   // με πληκτρολόγιο: κανένα «κλικ έξω» δεν κλείνει το πρώτο
  assert.equal(lista.hidden, true, 'το πρώτο έκλεισε');
  assert.equal(koumpi.getAttribute('aria-expanded'), 'false');
  assert.equal(l2.hidden, false);
  assert.match(l2.id, /^k-menou-\d+$/, 'χωρίς id: παίρνει ένα');
});

test('pedia (π.χ. τομή με ύψος): role=group, χωρίς menuitemradio, μένει ανοιχτό μετά την επιλογή, Esc κλείνει', async () => {
  const { doc, koumpi, lista, epiloges } = stise({ pedia: true });
  assert.equal(lista.getAttribute('role'), 'group');
  assert.equal(koumpi.getAttribute('aria-haspopup'), 'true');
  assert.equal(epiloges[0].getAttribute('role'), null);
  koumpi.dispatchEvent(ev('click'));
  epiloges[1].dispatchEvent(ev('click'));
  await tick();
  assert.equal(lista.hidden, false);
  assert.equal(koumpi.textContent, 'Εμφάνιση: Γραμμές▾');
  const e = ev('keydown', { key: 'ArrowDown' });
  epiloges[1].dispatchEvent(e);
  assert.equal(e.defaultPrevented, false, 'τα βελάκια μένουν στα πεδία (π.χ. ±0,01 στο ύψος)');
  epiloges[1].dispatchEvent(ev('keydown', { key: 'Escape' }));
  assert.equal(lista.hidden, true);
  assert.equal(doc.activeElement, koumpi);
});

test('apodesmeuse: τίποτε δεν ακούει πια· χωρίς λίστα ⇒ σφάλμα', () => {
  const { koumpi, lista, m } = stise();
  m.apodesmeuse();
  koumpi.dispatchEvent(ev('click'));
  assert.equal(lista.hidden, true);
  assert.throws(() => menou(koumpi, null), /λίστα/);
});

test('koino.css ενότητα 6: μόνο tokens, ορατή εστίαση, ✓ στο επιλεγμένο, ύψος 32 / αφή 44, κρυφό στην εκτύπωση', () => {
  const css = readFileSync(new URL('../../public/koino.css', import.meta.url), 'utf8');
  const k6 = css.slice(css.indexOf('/* ---- 6.')).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(k6.length > 400);
  assert.doesNotMatch(k6.replace(/var\([^)]*\)/g, ''), /#[0-9a-f]{3,8}\b/i);
  assert.match(k6, /\.k-menou-koumpi:focus-visible\{outline:3px solid var\(--focus\)/);
  assert.match(k6, /\.k-menou-lista button:focus-visible\{outline:3px solid var\(--focus\)/);
  assert.match(k6, /\.k-menou-lista button\[aria-checked="true"\]::before\{content:"\\2713"\}/);
  assert.match(k6, /\.k-menou-lista\[hidden\]\{display:none\}/);
  assert.match(k6, /@media \(pointer:coarse\)\{\.k-menou-koumpi,\.k-menou-lista button\{min-height:var\(--touch\)\}\}/);
  assert.match(k6, /@media print\{\.k-menou-lista\{display:none\}\}/);
});
