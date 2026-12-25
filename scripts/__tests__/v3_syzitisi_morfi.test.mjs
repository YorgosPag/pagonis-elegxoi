// ΘΕΜ-01: ώρα σχολίου στη συζήτηση. Χωρίς browser: καθαρή συνάρτηση + ψεύτικο document (όπως στα άλλα v3 τεστ).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MEGISTO_MIKOS, morfiImerominias, syzitisiUI } from '../../public/v3/syzitisi.js';

test('morfiImerominias: UTC (Z) γίνεται τοπική ώρα, όχι κομμένο κείμενο', () => {
  assert.equal(morfiImerominias('2026-12-20T10:00:00.000Z', 'Europe/Athens'), '2026-12-20 12:00');
  assert.equal(morfiImerominias('2026-07-20T10:00:00Z', 'Europe/Athens'), '2026-07-20 13:00', 'θερινή ώρα');
  assert.equal(morfiImerominias('2026-12-20T23:30:00Z', 'Europe/Athens'), '2026-12-21 01:30', 'αλλαγή ημέρας');
});

test('morfiImerominias: με offset, και η μεσάνυχτα είναι 00 (όχι 24)', () => {
  assert.equal(morfiImerominias('2026-12-20T11:30:00+02:00', 'Europe/Athens'), '2026-12-20 11:30');
  assert.equal(morfiImerominias('2026-12-20T22:00:00Z', 'Europe/Athens'), '2026-12-21 00:00');
});

test('morfiImerominias: άκυρο / κενό δεν σκάει και δεν κρύβεται', () => {
  assert.equal(morfiImerominias(''), '');
  assert.equal(morfiImerominias(undefined), '');
  assert.equal(morfiImerominias('αύριο το πρωί'), 'αύριο το πρωί');
});

// ελάχιστο ψεύτικο DOM: αρκεί για να τρέξει η φόρμα
function pseytiko() {
  const mk = tag => {
    const e = { tag, children: [], dataset: {}, attrs: {}, listeners: {}, className: '', textContent: '', disabled: false, value: '',
      setAttribute(k, v) { this.attrs[k] = v; }, append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children = c; },
      addEventListener(t, f) { this.listeners[t] = f; }, focus() { this.focused = true; }, remove() {}, requestSubmit() {},
      get lastElementChild() { return this.children[this.children.length - 1]; } };
    return e;
  };
  const egg = { createElement: mk };
  const doxeio = mk('div'); doxeio.ownerDocument = egg;
  return doxeio;
}
const dig = (n, f, out = []) => { if (f(n)) out.push(n); (n.children ?? []).forEach(c => typeof c === 'object' && dig(c, f, out)); return out; };
import { themaDiorthosis } from '../../public/v3/themata_bcf.js';
const opsi = () => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    orthogonal_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 },
    clipping_planes: [], components: { visibility: { default_visibility: true, exceptions: [] } },
  },
});
const THEMA = {
  ...themaDiorthosis({ titlos: 'Διόρθωση', stoixeia: ['2O2Fr$t4X7Zf8NOew3FLOH'], opsi: opsi(), syggrafeas: 'Γιώργος', ypefthynos: 'Α',
    guid: '3f2b8c1e-5d4a-4b6f-9a7e-0c1d2e3f4a5b', guidOpsis: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a', dimiourgia: '2026-12-20T10:00:00.000Z' }),
  sxolia: [],
};
const stoixeia = d => ({
  forma: dig(d, n => n.className === 'v3-syzitisi-forma')[0], pedio: dig(d, n => n.className === 'v3-syzitisi-keimeno')[0],
  koumpi: dig(d, n => String(n.className ?? '').split(' ').includes('v3-syzitisi-apostoli'))[0], minima: dig(d, n => n.className === 'v3-syzitisi-minima')[0],
  sxolia: () => dig(d, n => n.className === 'v3-syzitisi-sxolio'),
});
const stelne = f => f.listeners.submit({ preventDefault() {} });

test('syzitisiUI: χωρίς θέμα ή χωρίς σύνδεση η φόρμα είναι κλειστή και λέει γιατί', () => {
  const d = pseytiko(); const ui = syzitisiUI(d, { syggrafeas: 'Γιώργος' }); const e = stoixeia(d);
  assert.equal(e.koumpi.disabled, true);
  assert.equal(e.minima.textContent, 'Διάλεξε πρώτα ένα θέμα.');
  ui.ananeosi(THEMA);
  assert.equal(e.koumpi.disabled, false);

  const d2 = pseytiko(); const ui2 = syzitisiUI(d2, { syggrafeas: '  ' }); ui2.ananeosi(THEMA); const e2 = stoixeia(d2);
  assert.equal(e2.koumpi.disabled, true, 'μη συνδεδεμένος χρήστης');
  assert.equal(e2.minima.textContent, 'Χωρίς σύνδεση δεν γράφεις σχόλιο.');
  e2.pedio.value = 'x'; stelne(e2.forma);
  assert.equal(ui2.thema().sxolia.length, 0, 'ούτε με το χέρι δεν περνά σχόλιο');
});

test('syzitisiUI: κενό σχόλιο = μήνυμα, καμία αλλαγή· έγκυρο = allagi και καθαρό πεδίο', () => {
  const d = pseytiko(); const allages = [];
  const ui = syzitisiUI(d, { syggrafeas: 'Γιώργος', allagi: t => allages.push(t) }); ui.ananeosi(THEMA); const e = stoixeia(d);
  e.pedio.value = '   '; stelne(e.forma);
  assert.equal(e.minima.textContent, 'Γράψε πρώτα το σχόλιο.');
  assert.equal(allages.length, 0);
  e.pedio.value = 'Ξανακοίτα το φρεάτιο'; stelne(e.forma);
  assert.equal(allages.length, 1);
  assert.equal(allages[0].sxolia.at(-1).keimeno, 'Ξανακοίτα το φρεάτιο');
  assert.equal(allages[0].sxolia.at(-1).syggrafeas, 'Γιώργος');
  assert.equal(e.pedio.value, '');
  assert.equal(e.sxolia().length, 1);
});

test('syzitisiUI: πάνω από το όριο μεγέθους δεν στέλνεται και το κείμενο μένει', () => {
  const d = pseytiko(); const allages = [];
  const ui = syzitisiUI(d, { syggrafeas: 'Γιώργος', allagi: t => allages.push(t) }); ui.ananeosi(THEMA); const e = stoixeia(d);
  e.pedio.value = 'α'.repeat(MEGISTO_MIKOS + 1); stelne(e.forma);
  assert.equal(allages.length, 0);
  assert.equal(e.minima.textContent, 'Το σχόλιο δεν στάλθηκε: δεν είναι έγκυρο.');
  assert.equal(e.pedio.value.length, MEGISTO_MIKOS + 1, 'το κείμενο δεν χάνεται');
});
