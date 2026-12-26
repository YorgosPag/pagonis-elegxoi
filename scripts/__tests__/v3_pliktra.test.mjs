// ΣΥΓ-04: πλήκτρα του 3D (pliktra.js) — ποιο πλήκτρο κάνει τι (και με ελληνικό πληκτρολόγιο), μόνο όσο η εστίαση είναι
// στο 3D, ποτέ με Ctrl / Alt / ⌘ ή σε πεδίο κειμένου, Esc = καμία επιλογή μόνο αν κανείς άλλος δεν το πήρε, λίστα με «?».
// Ψεύτικο DOM (EventTarget της node), χωρίς browser· στην αληθινή σελίδα: selida_pliktra.test.mjs.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as perimene } from 'node:timers/promises';

const { pliktra, zoomPliktrou, energeiaPliktrou, ariaPliktrou, PLIKTRA_3D } = await import('../../public/v3/pliktra.js');
const { ariaSyntomefsis, vresEntoli } = await import('../../public/v3/mitroo_entolon.js');
const { Gegonota } = await import('../../public/v3/gegonota.js');

test('energeiaPliktrou: γράμματα με e.code ή ελληνικά, Shift+H, Esc, «?», τίποτα με Ctrl / Alt / ⌘', () => {
  assert.equal(energeiaPliktrou({ key: 'z', code: 'KeyZ' }), 'zoom');
  assert.equal(energeiaPliktrou({ key: 'ζ', code: '' }), 'zoom', 'ελληνικό πληκτρολόγιο χωρίς code');
  assert.equal(energeiaPliktrou({ key: 'η', code: 'KeyH' }), 'krypse');
  assert.equal(energeiaPliktrou({ key: 'Η', code: 'KeyH', shiftKey: true }), 'ola');
  assert.equal(energeiaPliktrou({ key: 'ι', code: 'KeyI' }), 'mono');
  assert.equal(energeiaPliktrou({ key: 'I', code: 'KeyI', shiftKey: true }), null, 'Shift+I: τίποτα');
  assert.equal(energeiaPliktrou({ key: 'g', code: 'KeyG' }), 'kanavos', 'G = κάναβος (ΣΥΓ-05)');
  assert.equal(energeiaPliktrou({ key: 'γ', code: '' }), 'kanavos', 'ελληνικό πληκτρολόγιο χωρίς code');
  assert.equal(energeiaPliktrou({ key: 'G', code: 'KeyG', shiftKey: true }), null, 'Shift+G: τίποτα');
  assert.equal(energeiaPliktrou({ key: 'g', code: 'KeyG', ctrlKey: true }), null, 'Ctrl+G μένει του browser');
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
  for (const en of ['zoom', 'krypse', 'mono', 'ola', 'kanavos', 'kamia', 'voitheia']) assert.ok(PLIKTRA_3D.some(p => p.energeia === en), en);
  assert.ok(PLIKTRA_3D.some(p => p.pliktra === 'F'), 'και το F (εστίαση) στη λίστα');
  assert.equal(ariaPliktrou('zoom'), 'Z');
  assert.equal(ariaPliktrou('ola'), 'Shift+H');
  for (const id of ['krypse', 'ola', 'kanavos']) assert.equal(ariaPliktrou(id), ariaSyntomefsis(vresEntoli(id).syntomefsi), `${id}: ίδια δήλωση με το μητρώο`);
  assert.equal(ariaPliktrou('kanavos'), 'G');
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

// document με φάσεις: πρώτα οι ακροατές capture, μετά οι bubble (με τη σειρά εγγραφής), εκτός αν κάποιος capture κάλεσε stopPropagation
function neoEgg() {
  const akr = [];
  return {
    activeElement: null,
    addEventListener(type, f, o = {}) {
      const x = { type, f, capture: !!o.capture };
      akr.push(x);
      o.signal?.addEventListener('abort', () => akr.splice(akr.indexOf(x), 1));
    },
    removeEventListener(type, f) { const i = akr.findIndex(x => x.type === type && x.f === f); if (i >= 0) akr.splice(i, 1); },
    dispatchEvent(e) {
      let stamatise = false;
      const stop = e.stopPropagation.bind(e);
      e.stopPropagation = () => { stamatise = true; stop(); };
      for (const fasi of [true, false]) {
        if (!fasi && stamatise) break;
        for (const x of akr.filter(a => a.type === e.type && a.capture === fasi)) x.f(e);
      }
      return !e.defaultPrevented;
    },
  };
}

function neo({ epilogi = true, prin = null } = {}) {
  const egg = neoEgg();
  egg.createElement = t => new Stoixeio(egg, t);
  const selida = new Stoixeio(egg, 'body'), goneas = new Stoixeio(egg, 'div'), canvas = new Stoixeio(egg, 'canvas');
  const pedio = new Stoixeio(egg, 'input'), exo = new Stoixeio(egg, 'button'), koumpi = new Stoixeio(egg, 'button');
  selida.append(goneas, exo); goneas.append(canvas, pedio, koumpi);
  if (prin) egg.addEventListener('keydown', prin);   // άλλο module (π.χ. plaisio.js) που μπήκε ΠΡΙΝ από το pliktra.js
  const ev = new Gegonota(), ak = new AbortController(), kliseis = [];
  let trexousa = epilogi ? { orofos: '1', id: 4 } : null, zoom = false, epipeda = 0;
  const api = {
    trexousa: () => trexousa,
    // ένα επίπεδο πίσω όσο υπάρχουν επίπεδα (μέρος → σύνολο)· στο εξωτερικό σύνολο false, όπως το epilogi.js
    meriPliktro: (key, mod) => {
      kliseis.push(`meri:${key}${mod?.shiftKey ? '+shift' : ''}`);
      if (key !== 'Escape' || !epipeda) return false;
      epipeda--; ev.emit('epilogi', { plithos: 1, meri: { synolo: 1, meros: epipeda ? 2 : null } });
      return true;
    },
    katharise: () => { kliseis.push('katharise'); trexousa = null; ev.emit('epilogi', null); },
    krypse: () => { kliseis.push('krypse'); return !!trexousa; },
    monoAuto: () => { kliseis.push('mono'); return !!trexousa; },
    deixeOla: () => { kliseis.push('ola'); },
  };
  let kanavos = true;
  const ctx = {
    canvas, ev, signal: ak.signal, epilogi: { api },
    kanavos: { api: { enallagi: () => { kanavos = !kanavos; kliseis.push(`kanavos:${kanavos}`); return kanavos; } } },
    plaisio: { zoom: n => { if (n === undefined) return zoom; zoom = !!n; kliseis.push(`zoom:${zoom}`); return zoom; } },
  };
  const p = pliktra(ctx);
  const pata = (key, code = '', mod = {}) => {
    const e = Object.assign(new Event('keydown', { cancelable: true }), { key, code, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...mod });
    egg.dispatchEvent(e);
    return e;
  };
  return { ctx, egg, goneas, canvas, pedio, exo, koumpi, ev, ak, api, kliseis, p, pata, lista: () => goneas.paidia.find(c => c.attrs.role === 'dialog'),
    epilexe: x => { trexousa = x; ev.emit('epilogi', x && { plithos: 1 }); },
    synolo: n => { epipeda = n; trexousa = { orofos: '1', id: 7 }; ev.emit('epilogi', { plithos: 1, meri: { synolo: 1, meros: n ? 2 : null } }); } };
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

test('G: άνοιγμα / κλείσιμο του κανάβου με την ΙΔΙΑ εντολή του κουμπιού (enallagi), και χωρίς επιλογή· όχι σε πεδίο', () => {
  const t = neo({ epilogi: false });
  t.pedio.focus();
  t.pata('g', 'KeyG');
  assert.deepEqual(t.kliseis, [], 'σε πεδίο κειμένου: τίποτα');
  t.canvas.focus();
  assert.equal(t.pata('g', 'KeyG').defaultPrevented, true);
  t.pata('γ', '');
  assert.deepEqual(t.kliseis, ['kanavos:false', 'kanavos:true']);
  assert.equal(t.pata('g', 'KeyG', { repeat: true }).defaultPrevented, false, 'κρατημένο: τίποτα');
  assert.equal(t.kliseis.length, 2);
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

  t.epilexe({ orofos: '1', id: 6 });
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

test('κρατημένο πλήκτρο (e.repeat): τίποτα, ώστε το Z / «?» να μην αναβοσβήνει', async () => {
  const t = neo();
  t.canvas.focus();
  t.pata('z', 'KeyZ');
  for (let i = 0; i < 5; i++) assert.equal(t.pata('z', 'KeyZ', { repeat: true }).defaultPrevented, false);
  assert.deepEqual(t.kliseis, ['zoom:true'], 'ένα πάτημα = ένα ζουμ, όσο κι αν κρατηθεί');
  t.pata('?', 'Slash', { shiftKey: true });
  t.pata('?', 'Slash', { shiftKey: true, repeat: true });
  t.pata('?', 'Slash', { shiftKey: true, repeat: true });
  assert.equal(t.p.voitheia(), true, 'η λίστα μένει ανοιχτή');
  t.p.voitheia(false); t.canvas.focus();
  t.pata('Escape', 'Escape', { repeat: true });
  await perimene(0);
  assert.deepEqual(t.kliseis, ['zoom:true'], 'ούτε το κρατημένο Esc καθαρίζει');
});

test('λίστα ανοιχτή: ΕΝΑ Esc την κλείνει πρώτα, ακόμη κι αν άλλος (ζουμ / ετικέτα) θα έπαιρνε το Esc', async () => {
  const alloi = [];
  const t = neo({ prin: e => { alloi.push(e.key); if (e.key === 'Escape') e.preventDefault(); } });
  t.canvas.focus();
  t.pata('?', 'Slash', { shiftKey: true });
  assert.equal(t.p.voitheia(), true);
  alloi.length = 0;
  const e = t.pata('Escape', 'Escape');
  assert.equal(t.p.voitheia(), false, 'έκλεισε με το πρώτο Esc');
  assert.equal(e.defaultPrevented, true);
  assert.deepEqual(alloi, [], 'το Esc δεν έφτασε στο ζουμ / ετικέτα: ακυρώνονται με το επόμενο');
  assert.equal(t.egg.activeElement, t.canvas);
  await perimene(0);
  assert.deepEqual(t.kliseis, [], 'ούτε η επιλογή');
  t.pata('Escape', 'Escape');
  assert.deepEqual(alloi, ['Escape'], 'το δεύτερο Esc πάει πια στους άλλους');
});

test('λίστα ανοιχτή: Z / H / I / Shift+H δεν αγγίζουν το μοντέλο · παγίδα εστίασης στο Tab · aria-modal', () => {
  const alloi = [];
  const t = neo({ prin: e => alloi.push(e.key) });
  t.canvas.focus();
  t.pata('?', 'Slash', { shiftKey: true });
  const lista = t.lista(), kleise = lista.paidia.find(c => c.tagName === 'BUTTON');
  assert.equal(lista.attrs['aria-modal'], 'true');
  alloi.length = 0;
  for (const [k, c, m] of [['z', 'KeyZ'], ['h', 'KeyH'], ['i', 'KeyI'], ['H', 'KeyH', { shiftKey: true }]]) t.pata(k, c, m);
  assert.deepEqual(t.kliseis, [], 'τίποτα στο μοντέλο');
  assert.deepEqual(alloi, [], 'ούτε σε άλλα modules (F, Ctrl+H, Tab των μερών): η λίστα είναι παράθυρο');
  assert.equal(t.pata('Tab', 'Tab').defaultPrevented, true);
  assert.equal(t.egg.activeElement, kleise, 'Tab: στο «Κλείσιμο»');
  t.pata('Tab', 'Tab', { shiftKey: true });
  assert.equal(t.egg.activeElement, kleise, 'Shift+Tab: μένει μέσα');
  assert.deepEqual(alloi, []);
  t.canvas.focus();   // κλικ στο 3D με τη λίστα ανοιχτή
  t.pata('h', 'KeyH');
  assert.deepEqual(t.kliseis, [], 'ούτε με την εστίαση στον canvas, όσο η λίστα είναι ανοιχτή');
  assert.equal(t.pata('?', 'Slash', { shiftKey: true }).defaultPrevented, true);
  assert.equal(t.p.voitheia(), false, '«?» την κλείνει');
  t.pata('h', 'KeyH');
  assert.deepEqual(t.kliseis, ['krypse'], 'κλειστή: τα πλήκτρα ξαναδουλεύουν');
});

test('σύνολο: Esc = ένα επίπεδο πίσω και με την εστίαση σε κουμπί του 3D· καμία επιλογή μόνο στο εξωτερικό σύνολο', async () => {
  const t = neo();
  t.synolo(2);
  t.koumpi.focus();
  t.pata('Escape', 'Escape');
  await perimene(0);
  assert.deepEqual(t.kliseis, ['meri:Escape'], 'ένα επίπεδο πίσω, όχι καθάρισμα');
  t.pata('Escape', 'Escape');
  await perimene(0);
  assert.deepEqual(t.kliseis, ['meri:Escape', 'meri:Escape']);
  t.pata('Escape', 'Escape');
  await perimene(0);
  assert.deepEqual(t.kliseis, ['meri:Escape', 'meri:Escape', 'meri:Escape', 'katharise'], 'εξωτερικό σύνολο: καμία επιλογή');

  const u = neo();
  u.synolo(1);
  u.canvas.focus();
  u.pata('Escape', 'Escape');
  u.synolo(0);   // το epilogi.js (εστίαση στον canvas) πήγε πίσω πρώτο
  await perimene(0);
  assert.deepEqual(u.kliseis, [], 'το πήρε το epilogi.js: όχι δεύτερο βήμα πίσω');
  u.pata('Escape', 'Escape');
  await perimene(0);
  assert.deepEqual(u.kliseis, ['meri:Escape', 'katharise'], 'εξωτερικό σύνολο με εστίαση στον canvas: καμία επιλογή');
});

test('zoomPliktrou: + / = / - και του αριθμητικού, ποτέ με Ctrl / Alt / ⌘ (ζουμ του browser)', () => {
  assert.deepEqual(['+', '=', '-', '_', 'a', undefined].map(key => zoomPliktrou({ key })), [1, 1, -1, 0, 0, 0]);
  assert.equal(zoomPliktrou({ key: '+', code: 'NumpadAdd' }), 1);
  assert.equal(zoomPliktrou({ key: '-', code: 'NumpadSubtract' }), -1);
  for (const m of ['ctrlKey', 'altKey', 'metaKey']) assert.equal(zoomPliktrou({ key: '+', [m]: true }), 0, m);
  assert.ok(PLIKTRA_3D.some(p => p.pliktra === '+ / −'), 'στη λίστα του «?»');
  assert.equal(ariaSyntomefsis(vresEntoli('zoom-3d').syntomefsi), '+ -', 'και στο μητρώο εντολών');
});

/** 3D (ορατό) και, έξω από αυτό, μια κάτοψη svg· η σελίδα ακούει κι αυτή το + / − στο document, όπως το index.html. */
function meKatopsi() {
  const t = neo(), vimata = [], selida = [];
  let orato3d = true, oratiKatopsi = true;
  const katopsi = new Stoixeio(t.egg, 'svg');
  t.goneas.parentElement.append(katopsi);
  t.canvas.getClientRects = () => (orato3d ? [1] : []);
  katopsi.getClientRects = () => (oratiKatopsi ? [1] : []);
  katopsi.closest = sel => (sel.includes('svg') ? katopsi : null);
  t.ctx.ploigisi = { zoomVima: f => vimata.push(f) };
  t.egg.addEventListener('keydown', e => { if (zoomPliktrou(e)) selida.push(e.key); });
  const xrisi = target => t.egg.dispatchEvent(Object.defineProperty(new Event('pointerdown'), 'target', { value: target }));
  return { ...t, vimata, selida, xrisi, katopsi, deixe: (a, b) => { orato3d = a; oratiKatopsi = b; } };
}

test('+ / −: ζουμάρει ΜΟΝΟ το σχέδιο που χρησιμοποιήθηκε τελευταίο, συνεχές με κρατημένο πλήκτρο', () => {
  const t = meKatopsi();
  t.exo.focus();
  assert.equal(t.pata('+').defaultPrevented, true, 'χωρίς εστίαση στο 3D');
  t.pata('-', 'Minus', { repeat: true });
  assert.deepEqual([t.vimata, t.selida], [[1, -1], []], 'το 3D το πήρε, η κάτοψη όχι');
  t.xrisi(t.katopsi);
  assert.equal(t.pata('+').defaultPrevented, false);
  assert.deepEqual([t.vimata.length, t.selida], [2, ['+']], 'μετά από χρήση της κάτοψης: μόνο η κάτοψη');
  t.xrisi(t.exo);
  t.pata('+');
  assert.equal(t.vimata.length, 2, 'κλικ σε κουμπί δεν αλλάζει το τελευταίο σχέδιο');
  t.deixe(true, false);
  t.pata('=');
  assert.equal(t.vimata.length, 3, 'η κάτοψη κρύφτηκε: το 3D');
  t.deixe(true, true); t.xrisi(t.canvas);
  t.pata('+');
  assert.equal(t.vimata.length, 4, 'μετά από χρήση του 3D: το 3D');
  t.deixe(false, true);
  t.pata('+');
  assert.equal(t.vimata.length, 4, 'κρυφό 3D: τίποτα');
});

test('+ / −: όχι σε πεδίο κειμένου, όχι με Ctrl, όχι με ανοιχτή λίστα, όχι μετά το κλείσιμο του viewer', () => {
  const t = meKatopsi();
  t.pedio.focus(); t.pata('+');
  t.canvas.focus(); t.pata('+', '', { ctrlKey: true });
  t.p.voitheia(true); t.pata('+'); t.p.voitheia(false);
  assert.deepEqual(t.vimata, []);
  t.pata('+'); t.ak.abort(); t.pata('+');
  assert.deepEqual(t.vimata, [1]);
});
