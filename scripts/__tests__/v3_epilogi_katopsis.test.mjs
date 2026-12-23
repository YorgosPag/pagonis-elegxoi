// ΕΠΙΛ-2D-01 (#221): πολλαπλή επιλογή στην κάτοψη — τρόποι κλικ / παραθύρου ίδιοι με το 3D, μετρητής, υπόδειξη, Esc.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  YPODEIXI, YPODEIXI_SYNTOMI, troposKlik, troposParathyrou, keimenoMetriti, katharizeiEsc, epilogiKatopsisUI,
} from '../../public/v3/epilogi_katopsis.js';
import { syndyasmos, eidosParathyrou } from '../../public/v3/logiki.js';
import { syllogiPlaisiou, ORIA } from '../../public/v3/plaisio_thematos.js';

const V3 = resolve(dirname(fileURLToPath(import.meta.url)), '../../public/v3');

test('troposKlik: σκέτο κλικ = νέα· Ctrl, Cmd και Shift = εναλλαγή (όπως το 3D)', () => {
  assert.equal(troposKlik({}), 'nea');
  assert.equal(troposKlik(), 'nea');
  for (const k of ['ctrlKey', 'metaKey', 'shiftKey']) assert.equal(troposKlik({ [k]: true }), 'enallagi', k);
  assert.equal(troposKlik({ altKey: true }), 'nea');
});

test('troposParathyrou: σκέτο = νέα, Ctrl / Cmd = προσθήκη, Alt = αφαίρεση (όπως το παράθυρο του 3D)', () => {
  assert.equal(troposParathyrou({ shiftKey: true }), 'nea');
  assert.equal(troposParathyrou({ shiftKey: true, ctrlKey: true }), 'prosthesi');
  assert.equal(troposParathyrou({ metaKey: true }), 'prosthesi');
  assert.equal(troposParathyrou({ shiftKey: true, altKey: true }), 'afairesi');
});

test('Ctrl/Shift+κλικ προσθέτει και αφαιρεί· το απλό κλικ ξεκινά από την αρχή (logiki.syndyasmos)', () => {
  let s = syndyasmos([], ['1#4'], troposKlik({}));
  s = syndyasmos(s, ['5#9'], troposKlik({ ctrlKey: true }));
  assert.deepEqual(s, ['1#4', '5#9']);   // στοιχεία από δύο ορόφους μαζί
  s = syndyasmos(s, ['1#7'], troposKlik({ shiftKey: true }));
  assert.deepEqual(s, ['1#4', '5#9', '1#7']);
  s = syndyasmos(s, ['5#9'], troposKlik({ ctrlKey: true }));
  assert.deepEqual(s, ['1#4', '1#7']);   // ξανά Ctrl+κλικ στο ίδιο = βγαίνει
  assert.deepEqual(syndyasmos(s, ['2#1'], troposKlik({})), ['2#1']);
});

test('παράθυρο: προς τα δεξιά = window (ολόκληρα μέσα), προς τα αριστερά = crossing (όσα τέμνει)', () => {
  assert.equal(eidosParathyrou(10, 200), 'window');
  assert.equal(eidosParathyrou(200, 10), 'crossing');
});

test('3D και κάτοψη μοιράζονται τους ίδιους τρόπους (μία πηγή: epilogi.js, plaisio.js)', () => {
  const ep = readFileSync(join(V3, 'epilogi.js'), 'utf8'), pl = readFileSync(join(V3, 'plaisio.js'), 'utf8');
  assert.match(ep, /import \{ troposKlik \} from '\.\/epilogi_katopsis\.js'/);
  assert.match(ep, /pollapli \? 'enallagi' : troposKlik\(e\)/);
  assert.match(pl, /import \{ troposParathyrou \} from '\.\/epilogi_katopsis\.js'/);
  assert.match(pl, /tropos: troposParathyrou\(e\)/);
  assert.match(readFileSync(join(V3, 'index.js'), 'utf8'), /export \* as epilogiKatopsis from '\.\/epilogi_katopsis\.js'/);
});

test('keimenoMetriti: ενικός, πληθυντικός, κενό', () => {
  assert.equal(keimenoMetriti(0), '');
  assert.equal(keimenoMetriti(-2), '');
  assert.equal(keimenoMetriti(NaN), '');
  assert.equal(keimenoMetriti(1), '1 επιλεγμένο');
  assert.equal(keimenoMetriti(3), '3 επιλεγμένα');
  assert.match(YPODEIXI, /Ctrl\/Shift\+κλικ/);
  assert.match(YPODEIXI, /Esc/);
  assert.match(YPODEIXI_SYNTOMI, /Ctrl\+κλικ/);
});

test('katharizeiEsc: μόνο σκέτο Esc, στην κάτοψη, χωρίς εργαλείο, έξω από πεδίο κειμένου, με επιλογή', () => {
  const ok = { plithos: 2, stinKatopsi: true };
  assert.equal(katharizeiEsc({ key: 'Escape' }, ok), true);
  assert.equal(katharizeiEsc({ key: 'Enter' }, ok), false);
  assert.equal(katharizeiEsc({ key: 'Escape', repeat: true }, ok), false);
  assert.equal(katharizeiEsc({ key: 'Escape', shiftKey: true }, ok), false);
  assert.equal(katharizeiEsc({ key: 'Escape', defaultPrevented: true }, ok), false);
  assert.equal(katharizeiEsc({ key: 'Escape' }, { ...ok, plithos: 0 }), false);
  assert.equal(katharizeiEsc({ key: 'Escape' }, { ...ok, stinKatopsi: false }), false);
  assert.equal(katharizeiEsc({ key: 'Escape' }, { ...ok, ergaleio: true }), false);
  assert.equal(katharizeiEsc({ key: 'Escape', target: { closest: s => (s.includes('textarea') ? {} : null) } }, ok), false);
});

test('«+ Θέμα»: το πλαίσιο κρατά ΟΛΑ τα επιλεγμένα (ως ORIA.stoixeia), όχι μόνο το πρώτο', () => {
  const feats = Array.from({ length: 25 }, (_, i) => ({ n: `Σ${i}`, ifc: 'IfcWall' }));
  const p = syllogiPlaisiou({ apo: 'katopsi', orofos: '1ΟΣ', simeio2d: { x: 1, y: 2 }, stoixeia: feats.slice(0, 3) });
  assert.equal(p.stoixeia.length, 3);
  const pp = syllogiPlaisiou({ apo: 'katopsi', orofos: '1ΟΣ', simeio2d: { x: 1, y: 2 }, stoixeia: feats });
  assert.equal(pp.stoixeia.length, ORIA.stoixeia);
  assert.deepEqual(pp.simeio, { x: 1, y: 2 });   // το σημείο του κλικ μένει (#218)
});

// --- ψεύτικο DOM για τον ελεγκτή
class Stoixeio {
  constructor(egg, tag) { this.ownerDocument = egg; this.tag = tag; this.paidia = []; this.parentNode = null; this.attrs = {};
    this.style = {}; this.akroates = {}; this.hidden = false; this.textContent = ''; this.title = ''; this.className = ''; }
  appendChild(c) { c.parentNode = this; this.paidia.push(c); return c; }
  remove() { if (this.parentNode) { this.parentNode.paidia = this.parentNode.paidia.filter(x => x !== this); this.parentNode = null; } }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  addEventListener(t, f, o = {}) { (this.akroates[t] ||= []).push(f); o.signal?.addEventListener('abort', () => { this.akroates[t] = this.akroates[t].filter(g => g !== f); }); }
  steile(t, e = {}) { (this.akroates[t] || []).forEach(f => f(e)); }
}
function stisimo({ epilegmena = [], energo } = {}) {
  const egg = new Stoixeio(null, '#document');
  egg.ownerDocument = egg; egg.activeElement = null;
  egg.createElement = t => new Stoixeio(egg, t);
  const goneas = new Stoixeio(egg, 'div'), svg = new Stoixeio(egg, 'svg');
  goneas.appendChild(svg);
  const akr = new Set(), klisi = [];
  const v3 = {
    on: (t, f) => { assert.equal(t, 'epilogi'); akr.add(f); return () => akr.delete(f); },
    epilogi: { epilegmena: () => epilegmena, katharise: () => { klisi.push('katharise'); akr.forEach(f => f(null)); } },
  };
  const emit = p => akr.forEach(f => f(p));
  let erg = false;
  const ui = epilogiKatopsisUI({ svg, v3, energo, ergaleio: () => erg });
  return { egg, goneas, svg, v3, ui, emit, klisi, akr, orisErgaleio: v => { erg = v; } };
}
const anamoni = () => new Promise(r => setTimeout(r, 0));

test('epilogiKatopsisUI: μετρητής στον γονέα, με role status, υπόδειξη και ενημέρωση από το συμβάν epilogi', () => {
  const { goneas, ui, emit } = stisimo({ epilegmena: [{ orofos: '1', id: 4 }, { orofos: '5', id: 9 }] });
  const m = ui.stoixeio;
  assert.equal(m.parentNode, goneas);
  assert.equal(m.getAttribute('role'), 'status');
  assert.equal(m.title, YPODEIXI);
  assert.equal(ui.plithos(), 2);
  assert.match(m.textContent, /^2 επιλεγμένα · Esc/);
  emit({ plithos: 3 });
  assert.match(m.textContent, /^3 επιλεγμένα/);
  emit(null);
  assert.equal(m.textContent, YPODEIXI_SYNTOMI);
  emit({ plithos: 1 });
  assert.match(m.textContent, /^1 επιλεγμένο · /);
});

test('epilogiKatopsisUI: Esc με τον δείκτη στην κάτοψη καθαρίζει την επιλογή (μετά τους άλλους ακροατές)', async () => {
  const { egg, svg, ui, emit, klisi, orisErgaleio } = stisimo();
  emit({ plithos: 2 });
  egg.steile('keydown', { key: 'Escape' });   // δείκτης έξω από την κάτοψη
  await anamoni();
  assert.deepEqual(klisi, []);
  svg.steile('pointerenter');
  orisErgaleio(true);
  egg.steile('keydown', { key: 'Escape' });   // δουλεύει εργαλείο: εκείνο ακυρώνεται πρώτα
  await anamoni();
  assert.deepEqual(klisi, []);
  orisErgaleio(false);
  const e = { key: 'Escape', defaultPrevented: false };
  egg.steile('keydown', e);
  e.defaultPrevented = true;                     // άλλος ακροατής το πήρε στο μεταξύ
  await anamoni();
  assert.deepEqual(klisi, []);
  egg.steile('keydown', { key: 'Escape' });
  await anamoni();
  assert.deepEqual(klisi, ['katharise']);
  assert.equal(ui.plithos(), 0);
  svg.steile('pointerleave');
  emit({ plithos: 1 });
  egg.steile('keydown', { key: 'Escape' });
  await anamoni();
  assert.deepEqual(klisi, ['katharise']);
});

test('epilogiKatopsisUI: κρυφό έξω από τη σύνδεση με το 3D, katastrofi καθαρίζει, χωρίς svg / v3 τίποτα', async () => {
  let en = false;
  const { egg, svg, ui, emit, klisi, akr } = stisimo({ energo: () => en });
  assert.equal(ui.stoixeio.hidden, true);
  emit({ plithos: 2 });
  svg.steile('pointerenter');
  egg.steile('keydown', { key: 'Escape' });
  await anamoni();
  assert.deepEqual(klisi, []);
  en = true; ui.enimerose();
  assert.equal(ui.stoixeio.hidden, false);
  ui.katastrofi();
  assert.equal(ui.stoixeio.parentNode, null);
  assert.equal(akr.size, 0);
  egg.steile('keydown', { key: 'Escape' });
  await anamoni();
  assert.deepEqual(klisi, []);
  assert.deepEqual(epilogiKatopsisUI({}), {});
  assert.deepEqual(epilogiKatopsisUI({ svg }), {});
});
