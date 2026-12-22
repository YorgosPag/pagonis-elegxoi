// 3D-ΟΡΟΦ-04 (#344): κουμπί «Αχνός όροφος» (axnos_orofos.js) — κλειστό από προεπιλογή, Πάνω / Κάτω, ανενεργό σε «Όλο»,
// «Κάτω» ανενεργό σε «Ως εδώ», αποθήκευση. Ψεύτικο DOM (EventTarget της node), χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  diavaseAxno, troposAxnou, koumpiaAxnou, metaKlik, htmlAxnou, axnosOrofosUI, ARXIKO_AXNOU, KLEIDI_AXNOU,
} from '../../public/v3/axnos_orofos.js';

test('diavaseAxno: χωρίς τιμή ή με άκυρη τιμή → κλειστό, Πάνω', () => {
  assert.deepEqual(diavaseAxno(null), { energo: false, kateuthynsi: 'panw' });
  assert.deepEqual(diavaseAxno(undefined), ARXIKO_AXNOU);
  assert.deepEqual(diavaseAxno('{xalasmeno'), ARXIKO_AXNOU);
  assert.deepEqual(diavaseAxno('42'), ARXIKO_AXNOU);
  assert.deepEqual(diavaseAxno('{"energo":"nai","kateuthynsi":"plagia"}'), ARXIKO_AXNOU);
  assert.deepEqual(diavaseAxno('{"energo":true,"kateuthynsi":"kato"}'), { energo: true, kateuthynsi: 'kato' });
});

test('troposAxnou: κλειστό → off· ανοιχτό → panw / kato', () => {
  assert.equal(troposAxnou(ARXIKO_AXNOU), 'off');
  assert.equal(troposAxnou({ energo: false, kateuthynsi: 'kato' }), 'off');
  assert.equal(troposAxnou({ energo: true, kateuthynsi: 'panw' }), 'panw');
  assert.equal(troposAxnou({ energo: true, kateuthynsi: 'kato' }), 'kato');
  assert.equal(troposAxnou(null), 'off');
});

test('koumpiaAxnou: «Όλο» = όλα ανενεργά· «Ως εδώ» = ανενεργό το «Κάτω»· κλειστό = ανενεργά τα Πάνω / Κάτω', () => {
  const on = { energo: true, kateuthynsi: 'panw' };
  const olo = koumpiaAxnou(on, 'all');
  assert.ok(olo.on.disabled && olo.panw.disabled && olo.kato.disabled);
  assert.equal(olo.on.pressed, true, 'η επιλογή μένει, απλώς δεν εφαρμόζεται');
  const one = koumpiaAxnou(on, 'one');
  assert.ok(!one.on.disabled && !one.panw.disabled && !one.kato.disabled);
  assert.equal(one.panw.pressed, true); assert.equal(one.kato.pressed, false);
  const upto = koumpiaAxnou(on, 'upto');
  assert.ok(!upto.on.disabled && !upto.panw.disabled && upto.kato.disabled);
  const kleisto = koumpiaAxnou(ARXIKO_AXNOU, 'one');
  assert.equal(kleisto.on.pressed, false);
  assert.ok(!kleisto.on.disabled && kleisto.panw.disabled && kleisto.kato.disabled);
});

test('metaKlik: εναλλαγή και κατεύθυνση', () => {
  assert.deepEqual(metaKlik(ARXIKO_AXNOU, 'on'), { energo: true, kateuthynsi: 'panw' });
  assert.deepEqual(metaKlik({ energo: true, kateuthynsi: 'panw' }, 'on'), { energo: false, kateuthynsi: 'panw' });
  assert.deepEqual(metaKlik({ energo: true, kateuthynsi: 'panw' }, 'kato'), { energo: true, kateuthynsi: 'kato' });
  const k = { energo: true, kateuthynsi: 'kato' };
  assert.equal(metaKlik(k, 'allo'), k);
});

test('htmlAxnou: τρία κουμπιά με aria-pressed, disabled όπου πρέπει, ασφαλείς τίτλοι', () => {
  const h = htmlAxnou(ARXIKO_AXNOU, 'one');
  assert.equal((h.match(/<button /g) || []).length, 3);
  assert.match(h, /data-ax="on" aria-pressed="false" title=/);
  assert.match(h, /data-ax="panw" aria-pressed="true" disabled/);
  assert.match(h, />Αχνός όροφος<\/button>/);
  assert.doesNotMatch(h, /title="[^"]*[<>][^"]*"/);
});

// --- ψεύτικο DOM ---
class Koumpi {
  constructor(attrs) { this.dataset = { ax: attrs['data-ax'] }; this.attrs = attrs; this.disabled = 'disabled' in attrs; this.title = attrs.title; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k]; }
  closest(sel) { return sel === '[data-ax]' ? this : null; }
}
class Gonios extends EventTarget {
  #html = ''; koumpia = []; hidden = true;
  set innerHTML(h) {
    this.#html = h;
    this.koumpia = [...h.matchAll(/<button ([^>]*)>/g)].map(m => {
      const a = {}; for (const x of m[1].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) a[x[1]] = x[2] ?? ''; return new Koumpi(a);
    });
  }
  get innerHTML() { return this.#html; }
  querySelectorAll() { return this.koumpia; }
  klik(ti) { const b = this.koumpia.find(k => k.dataset.ax === ti); const e = new Event('click'); Object.defineProperty(e, 'target', { value: b }); this.dispatchEvent(e); }
}
const neaApothiki = (arxiki = {}) => {
  const m = new Map(Object.entries(arxiki));
  return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};
const neosV3 = leitourgia => {
  const akr = new Map(), tropoi = [];
  return {
    tropoi, leitourgia,
    fantasmataTropos: t => tropoi.push(t),
    on: (t, f) => { akr.set(t, f); return () => akr.delete(t); },
    emit: (t, d) => akr.get(t)?.(d),
    akroates: akr,
  };
};

test('axnosOrofosUI: χωρίς αποθήκευση → off στον viewer· κλικ → panw· Κάτω → kato· ξανά κλικ → off· όλα αποθηκεύονται', () => {
  const g = new Gonios(), v3 = neosV3('one'), ap = neaApothiki();
  const ui = axnosOrofosUI(g, v3, { apothiki: ap });
  assert.equal(g.hidden, false);
  assert.deepEqual(v3.tropoi, ['off']);
  g.klik('panw');
  assert.deepEqual(v3.tropoi, ['off'], 'ανενεργό κουμπί δεν κάνει τίποτα');
  g.klik('on');
  assert.equal(v3.tropoi.at(-1), 'panw');
  assert.deepEqual(JSON.parse(ap.m.get(KLEIDI_AXNOU)), { energo: true, kateuthynsi: 'panw' });
  g.klik('kato');
  assert.equal(v3.tropoi.at(-1), 'kato');
  assert.equal(g.koumpia.find(k => k.dataset.ax === 'kato').getAttribute('aria-pressed'), 'true');
  g.klik('on');
  assert.equal(v3.tropoi.at(-1), 'off');
  assert.deepEqual(ui.katastasi(), { energo: false, kateuthynsi: 'kato', leitourgia: 'one', tropos: 'off' });
});

test('axnosOrofosUI: θυμάται την επιλογή· ακολουθεί τη λειτουργία από το «orofoi»· katastrofi', () => {
  const g = new Gonios(), v3 = neosV3('one');
  const ap = neaApothiki({ k: '{"energo":true,"kateuthynsi":"kato"}' });
  const ui = axnosOrofosUI(g, v3, { apothiki: ap, kleidi: 'k' });
  assert.deepEqual(v3.tropoi, ['kato']);
  v3.emit('orofoi', { leitourgia: 'all' });
  assert.ok(g.koumpia.every(k => k.disabled), 'σε «Όλο» όλα ανενεργά');
  g.klik('on');
  assert.deepEqual(v3.tropoi, ['kato'], 'σε «Όλο» το κλικ δεν αλλάζει τίποτα');
  v3.emit('orofoi', { leitourgia: 'upto' });
  assert.equal(g.koumpia.find(k => k.dataset.ax === 'on').disabled, false);
  assert.equal(g.koumpia.find(k => k.dataset.ax === 'kato').disabled, true);
  ui.katastrofi();
  assert.equal(v3.akroates.size, 0);
  assert.equal(g.innerHTML, ''); assert.equal(g.hidden, true);
});

test('axnosOrofosUI: αποθήκη που πετάει σφάλμα (ιδιωτική περιήγηση) δεν σπάει τίποτα', () => {
  const g = new Gonios(), v3 = neosV3('one');
  const ap = { getItem() { throw new Error('όχι'); }, setItem() { throw new Error('όχι'); } };
  axnosOrofosUI(g, v3, { apothiki: ap });
  g.klik('on');
  assert.deepEqual(v3.tropoi, ['off', 'panw']);
});
