// ΣΥΓ-04 (#356): πλήκτρα του 3D (pliktra.js) — ποιο πλήκτρο κάνει τι (και με ελληνικό πληκτρολόγιο), μόνο όσο η εστίαση είναι
// στο 3D, ποτέ με Ctrl / Alt / ⌘ ή σε πεδίο κειμένου, Esc = καμία επιλογή μόνο αν κανείς άλλος δεν το πήρε, λίστα με «?».
// Ψεύτικο DOM (EventTarget της node), χωρίς browser· στην αληθινή σελίδα: selida_pliktra.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as perimene } from 'node:timers/promises';

const { pliktra, energeiaPliktrou, ariaPliktrou, PLIKTRA_3D } = await import('../../public/v3/pliktra.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');

test('energeiaPliktrou: γράμματα με e.code ή ελληνικά, Shift+H, Esc, «?», τίποτα με Ctrl / Alt / ⌘', () => {
  assert.equal(energeiaPliktrou({ key: 'z', code: 'KeyZ' }), 'zoom');
  assert.equal(energeiaPliktrou({ key: 'ζ', code: '' }), 'zoom', 'ελληνικό πληκτρολόγιο χωρίς code');
  assert.equal(energeiaPliktrou({ key: 'η', code: 'KeyH' }), 'krypse');
  assert.equal(energeiaPliktrou({ key: 'Η', code: 'KeyH', shiftKey: true }), 'ola');
  assert.equal(energeiaPliktrou({ key: 'ι', code: 'KeyI' }), 'mono');
  assert.equal(energeiaPliktrou({ key: 'I', code: 'KeyI', shiftKey: true }), null, 'Shift+I: τίποτα');
  assert.equal(energeiaPliktrou({ key: 'Escape', code: 'Escape' }), 'kamia');
  assert.equal(energeiaPliktrou({ key: '?', code: 'Slash', shiftKey: true }), 'voitheia');
  for (const m of ['ctrlKey', 'altKey', 'metaKey']) {
    assert.equal(energeiaPliktrou({ key: 'h', code: 'KeyH', [m]: true }), null, `${m}+H μένει του browser`);
    assert.equal(energeiaPliktrou({ key: 'Escape', [m]: true }), null);
  }
  assert.equal(energeiaPliktrou({ key: 'f', code: 'KeyF' }), null, 'το F το έχει ήδη το ploigisi.js');
  assert.equal(energeiaPliktrou({ key: 'a', code: 'KeyA' }), null);
  assert.equal(energeiaPliktrou(), null);
});

test('PLIKTRA_3D: κάθε ενέργεια του module έχει γραμμή στη λίστα · ariaPliktrou', () => {
  for (const en of ['zoom', 'krypse', 'mono', 'ola', 'kamia', 'voitheia']) assert.ok(PLIKTRA_3D.some(p => p.energeia === en), en);
  assert.ok(PLIKTRA_3D.some(p => p.pliktra === 'F'), 'και το F (εστίαση) στη λίστα');
  assert.equal(ariaPliktrou('zoom'), 'Z');
  assert.equal(ariaPliktrou('ola'), 'Shift+H');
  assert.equal(ariaPliktrou('tipota'), null);
});

// --- ψεύτικο DOM
class Stoixeio extends EventTarget {
  constructor(egg, tag) { super(); Object.assign(this, { egg, tagName: tag.toUpperCase(), style: {}, paidia: [], attrs: {}, hidden: false, parentElement: null, className: '', textContent: '', tabIndex: 0 }); }
  append(...c) { for (const x of c) if (typeof x === 'object') { x.parentElement = this; this.paidia.push(x); } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  remove() { if (this.parentElement) this.parentElement.paidia = this.parentElement.paidia.filter(c => c !== this); this.parentElement = null; }
  contains(x) { for (let p = x; p; p = p.parentElement) if (p === this) return true; return false; }
  closest(sel) { for (let p = this; p; p = p.parentElement) if (/input|textarea|select/i.test(p.tagName) && sel.includes(p.tagName.toLowerCase())) return p; return null; }
  focus() { this.egg.activeElement = this; }
  get ownerDocument() { return this.egg; }
  ola() { return [this, ...this.paidia.flatMap(p => p.ola())]; }
}

function neo({ epilogi = true } = {}) {
  const egg = Object.assign(new EventTarget(), { activeElement: null });
  egg.createElement = t => new Stoixeio(egg, t);
  const selida = new Stoixeio(egg, 'body'), goneas = new Stoixeio(egg, 'div'), canvas = new Stoixeio(egg, 'canvas');
  const pedio = new Stoixeio(egg, 'input'), exo = new Stoixeio(egg, 'button');
  selida.append(goneas, exo); goneas.append(canvas, pedio);
  const ev = new Gegonota(), ak = new AbortController(), kliseis = [];
  let trexousa = epilogi ? { orofos: '1', id: 4 } : null, zoom = false;
  const api = {
    trexousa: () => trexousa,
    katharise: () => { kliseis.push('katharise'); trexousa = null; ev.emit('epilogi', null); },
    krypse: () => { kliseis.push('krypse'); return !!trexousa; },
    monoAuto: () => { kliseis.push('mono'); return !!trexousa; },
    deixeOla: () => { kliseis.push('ola'); },
  };
  const ctx = {
    canvas, ev, signal: ak.signal, epilogi: { api },
    plaisio: { zoom: n => { if (n === undefined) return zoom; zoom = !!n; kliseis.push(`zoom:${zoom}`); return zoom; } },
  };
  const p = pliktra(ctx);
  const pata = (key, code = '', mod = {}) => {
    const e = Object.assign(new Event('keydown', { cancelable: true }), { key, code, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...mod });
    egg.dispatchEvent(e);
    return e;
  };
  return { egg, goneas, canvas, pedio, exo, ev, ak, api, kliseis, p, pata, lista: () => goneas.paidia.find(c => c.attrs.role === 'dialog'),
    epilexe: x => { trexousa = x; ev.emit('epilogi', x && { plithos: 1 }); } };
}

test('Z / H / I / Shift+H: η ίδια εντολή με τα κουμπιά, μόνο με την εστίαση στο 3D, preventDefault μόνο όταν έγινε κάτι', () => {
  const t = neo();
  t.exo.focus();
  assert.equal(t.pata('h', 'KeyH').defaultPrevented, false, 'εστίαση έξω από το 3D: τίποτα');
  assert.deepEqual(t.kliseis, []);
  t.pedio.focus();
  t.pata('h', 'KeyH');
  assert.deepEqual(t.kliseis, [], 'σε πεδίο κειμένου: τίποτα');
  t.canvas.focus();
  assert.equal(t.pata('h', 'KeyH').defaultPrevented, true);
  assert.equal(t.pata('ι', 'KeyI').defaultPrevented, true);
  assert.equal(t.pata('H', 'KeyH', { shiftKey: true }).defaultPrevented, true);
  assert.equal(t.pata('z', 'KeyZ').defaultPrevented, true);
  t.pata('z', 'KeyZ');
  assert.deepEqual(t.kliseis, ['krypse', 'mono', 'ola', 'zoom:true', 'zoom:false']);
  assert.equal(t.pata('h', 'KeyH', { ctrlKey: true }).defaultPrevented, false, 'Ctrl+H: το epilogi.js');
  const pr = Object.assign(new Event('keydown', { cancelable: true }), { key: 'z', code: 'KeyZ' });
  pr.preventDefault(); t.egg.dispatchEvent(pr);
  assert.equal(t.kliseis.length, 5, 'ό,τι πήρε άλλος (defaultPrevented) μένει εκεί');
  t.epilexe(null);
  assert.equal(t.pata('h', 'KeyH').defaultPrevented, false, 'χωρίς επιλογή το H δεν κάνει τίποτα: δεν το κρατά');
});

test('Esc = καμία επιλογή: μετά από τους άλλους, όχι αν το πήρε άλλος ή άλλαξε η επιλογή, όχι χωρίς εστίαση', async () => {
  const t = neo();
  t.canvas.focus();
  const e = t.pata('Escape', 'Escape');
  assert.equal(e.defaultPrevented, false, 'το Esc δεν «καταναλώνεται»');
  assert.deepEqual(t.kliseis, [], 'όχι αμέσως');
  await perimene(0);
  assert.deepEqual(t.kliseis, ['katharise']);

  t.epilexe({ orofos: '1', id: 5 });
  t.pata('Escape', 'Escape').preventDefault();   // π.χ. ακύρωση του ζουμ (plaisio.js) μετά από εμάς
  await perimene(0);
  assert.equal(t.kliseis.length, 1, 'το πήρε άλλος: η επιλογή μένει');

  t.pata('Escape', 'Escape');
  t.epilexe({ orofos: '1', id: 6 });   // το epilogi.js πήγε ένα επίπεδο πίσω (σύνολο)
  await perimene(0);
  assert.equal(t.kliseis.length, 1, 'η επιλογή άλλαξε στο μεταξύ: μένει');

  t.ev.emit('epilogi', { plithos: 1, meri: { synolo: 1, meros: 2 } });
  t.pata('Escape', 'Escape');
  await perimene(0);
  assert.equal(t.kliseis.length, 1, 'σύνολο με εστίαση στον canvas: το Esc είναι του epilogi.js');

  t.ev.emit('epilogi', { plithos: 1 });
  t.exo.focus();
  t.pata('Escape', 'Escape');
  await perimene(0);
  assert.equal(t.kliseis.length, 1, 'εστίαση έξω από το 3D: το Esc μένει της σελίδας');
});

test('«?»: ανοίγει / κλείνει τη λίστα, Esc την κλείνει πρώτα και η εστίαση γυρίζει · katastrofi', async () => {
  const t = neo();
  const lista = t.lista();
  assert.ok(lista && lista.hidden, 'υπάρχει, κρυφή');
  assert.equal(lista.attrs['aria-label'], 'Πλήκτρα του 3D');
  const kbd = lista.ola().filter(x => x.tagName === 'KBD').map(x => x.textContent);
  assert.deepEqual(kbd, PLIKTRA_3D.map(p => p.pliktra), 'όλα τα πλήκτρα στη λίστα');
  const anoixe = [];
  t.ev.on('voitheiaPliktron', n => anoixe.push(n));
  t.canvas.focus();
  assert.equal(t.pata('?', 'Slash', { shiftKey: true }).defaultPrevented, true);
  assert.equal(lista.hidden, false);
  assert.equal(t.egg.activeElement, lista, 'η εστίαση στη λίστα');
  const e = t.pata('Escape', 'Escape');
  assert.equal(e.defaultPrevented, true);
  assert.equal(lista.hidden, true);
  assert.equal(t.egg.activeElement, t.canvas, 'η εστίαση γυρίζει στο 3D');
  await perimene(0);
  assert.deepEqual(t.kliseis, [], 'το Esc έκλεισε τη λίστα, όχι και την επιλογή');
  assert.equal(t.p.voitheia(true), true);
  lista.paidia.find(c => c.tagName === 'BUTTON').dispatchEvent(new Event('click'));
  assert.equal(t.p.voitheia(), false, '«Κλείσιμο»');
  assert.deepEqual(anoixe, [true, false, true, false]);
  t.p.katastrofi(); t.ak.abort();
  assert.equal(t.lista(), undefined, 'η λίστα φεύγει');
  t.canvas.focus();
  t.pata('h', 'KeyH');
  assert.deepEqual(t.kliseis, [], 'μετά το τέλος: κανένα πλήκτρο');
});
