// ΘΕΜ-ΠΛΑΙΣΙΟ (Γιώργος 21/12/2026): αυτόματο πλαίσιο νέου θέματος (όροφος, χώρος, στοιχείο, αναθεώρηση, προέλευση).
// Ψεύτικα δεδομένα μόνο· χωρίς browser, χωρίς βάση, χωρίς δίκτυο.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  anatheorisiApoEggrafo, dlPlaisiou, egkyroPlaisio, egkyroSimeio, grammesPlaisiou, katigoria, keimenoSimeiou, ORIA,
  protinomenosTitlos, stoixeioApoFeature, syllogiPlaisiou, syntomoPlaisio, xoroiSe3d, xoroiSeKatopsi,
} from '../../public/v3/plaisio_thematos.js';
import { egkyroThema3d, themaDiorthosis } from '../../public/v3/themata_bcf.js';
import { eggrafiApoThema, themaApoEggrafi } from '../../public/v3/themata_vasi.js';
import { syzitisiUI } from '../../public/v3/syzitisi.js';

const G1 = '2O2Fr$t4X7Zf8NOew3FLOH', G2 = '1aB2cD3eF4gH5iJ6kL7mN8';
const tetragono = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// ιδιοκτησία 10×10 και κλιμακοστάσιο 3×3 μέσα της, και ένα διπλανό διαμέρισμα
const PERIOXES = [
  { t: 'ΣΚ-1', p: tetragono(2, 2, 5, 5), h: [] },
  { t: 'A-ME-5.02', p: tetragono(0, 0, 10, 10), h: [] },
  { t: 'A-ME-5.03', p: tetragono(10, 0, 20, 10), h: [] },
  { t: '', p: tetragono(0, 0, 30, 30), h: [] },   // χωρίς ετικέτα: δεν μετρά
];
const FEATS = [
  { gid: G1, ifc: 'IfcCovering.FLOORING', typos: 'Πάτημα', n: 'ΠΑΤΗΜΑ_5_04', bb: [0, 0, 0, 1, 1, 1] },
  { gid: [G2], ifc: 'IfcStair', n: 'ΣΚΑΛΑ_Α', bb: [0, 0, 0, 3, 3, 3] },
  { ifc: 'IfcSpace', kod: 'A-ME-5.02', n: 'Σαλόνι', bb: [0, 14, -10, 10, 17, 0] },
  { ifc: 'IfcZone', n: 'ΙΔΙΟΚΤΗΣΙΑ_Α', bb: [-1, 14, -11, 20, 18, 1] },
  { ifc: 'IfcSpace', n: 'Άλλος', bb: [50, 14, 50, 60, 17, 60] },
];

test('egkyroSimeio: κάτοψη {x, y}, 3D [x, y, z], στρογγυλά στο χιλιοστό, σκουπίδια έξω', () => {
  assert.deepEqual(egkyroSimeio({ x: 1.23456, y: -0.0001 }), { x: 1.235, y: 0 });
  assert.deepEqual(egkyroSimeio([1, 2.0004, -3]), { x: 1, y: 2, z: -3 });
  assert.equal(egkyroSimeio({ x: NaN, y: 1 }), null);
  assert.equal(egkyroSimeio({ x: 2e6, y: 1 }), null);
  assert.equal(egkyroSimeio([1, 2]), null);
  assert.equal(egkyroSimeio('1,2'), null);
});

test('anatheorisiApoEggrafo: κωδικός αναθεώρησης από το όνομα, αλλιώς το όνομα του αρχείου', () => {
  assert.equal(anatheorisiApoEggrafo('ZERVA_ARCH_P05.ifc'), 'P05');
  assert.equal(anatheorisiApoEggrafo('C:\\models\\zerva-p12-final.ifc'), 'P12');
  assert.equal(anatheorisiApoEggrafo('ΚΟΛΟΚΥΘΑ_ΚΥΡΙΟ.c4d'), 'ΚΟΛΟΚΥΘΑ_ΚΥΡΙΟ.c4d');
  assert.equal(anatheorisiApoEggrafo('TOP05.ifc'), 'TOP05.ifc', 'όχι μέσα σε λέξη');
  assert.equal(anatheorisiApoEggrafo(null), null);
  assert.equal(anatheorisiApoEggrafo(''), null);
});

test('xoroiSeKatopsi: από τη μεγαλύτερη περιοχή στη μικρότερη, χωρίς κενές ετικέτες και διπλά', () => {
  assert.deepEqual(xoroiSeKatopsi(PERIOXES, { x: 3, y: 3 }), ['A-ME-5.02', 'ΣΚ-1']);
  assert.deepEqual(xoroiSeKatopsi(PERIOXES, { x: 8, y: 8 }), ['A-ME-5.02']);
  assert.deepEqual(xoroiSeKatopsi(PERIOXES, { x: 25, y: 25 }), []);
  assert.deepEqual(xoroiSeKatopsi(PERIOXES, null), []);
  assert.deepEqual(xoroiSeKatopsi([...PERIOXES, PERIOXES[0]], { x: 3, y: 3 }), ['A-ME-5.02', 'ΣΚ-1']);
  // τρύπα: το σημείο στην τρύπα δεν είναι μέσα
  assert.deepEqual(xoroiSeKatopsi([{ t: 'Αυλή', p: tetragono(0, 0, 10, 10), h: [tetragono(4, 4, 6, 6)] }], { x: 5, y: 5 }), []);
});

test('xoroiSe3d: IfcSpace / IfcZone που περιέχουν το σημείο, κωδικός πριν από το όνομα, ο μεγαλύτερος πρώτα', () => {
  assert.deepEqual(xoroiSe3d(FEATS, [5, 15, -5]), ['ΙΔΙΟΚΤΗΣΙΑ_Α', 'A-ME-5.02']);
  assert.deepEqual(xoroiSe3d(FEATS, [0.5, 0.5, 0.5]), [], 'στοιχεία που δεν είναι χώροι δεν μετρούν');
  assert.deepEqual(xoroiSe3d(FEATS, { x: 5, y: 15 }), [], 'χωρίς z δεν ψάχνει στο 3D');
  assert.deepEqual(xoroiSe3d(null, [5, 15, -5]), []);
});

test('stoixeioApoFeature: κλάση IFC + όνομα, πρώτο έγκυρο GlobalId', () => {
  assert.deepEqual(stoixeioApoFeature(FEATS[0]), { gid: G1, klasi: 'IfcCovering.FLOORING', onoma: 'ΠΑΤΗΜΑ_5_04' });
  assert.deepEqual(stoixeioApoFeature(FEATS[1]), { gid: G2, klasi: 'IfcStair', onoma: 'ΣΚΑΛΑ_Α' });
  assert.deepEqual(stoixeioApoFeature({ gid: 'όχι-guid', ifc: ['IfcWall'], typos: 'Τ20' }), { gid: null, klasi: 'IfcWall', onoma: 'Τ20' });
  assert.equal(stoixeioApoFeature({}), null);
  assert.equal(stoixeioApoFeature(null), null);
});

test('syllogiPlaisiou από την κάτοψη: όροφος, χώροι, στοιχείο, αναθεώρηση, έκδοση, σημείο', () => {
  const p = syllogiPlaisiou({ apo: 'katopsi', orofos: '5ΟΣ', perioxes: PERIOXES, simeio2d: { x: 3.14159, y: 3 }, stoixeia: [],
    eggrafo: 'ZERVA_P05.ifc', ekdosi: '45.22.0' });
  assert.deepEqual(p, { v: 1, apo: 'katopsi', orofos: '5ΟΣ', xoros: 'A-ME-5.02 · ΣΚ-1', stoixeia: [], anatheorisi: 'P05', ekdosi: '45.22.0', simeio: { x: 3.142, y: 3 } });
  assert.equal(protinomenosTitlos(p), '5ΟΣ · A-ME-5.02 · Σκάλα', 'ΣΚ-… χωρίς στοιχείο 3D → «Σκάλα»');
});

test('syllogiPlaisiou από το 3D: χώροι κάτοψης + IfcSpace, σημείο του 3D, στοιχεία με κλάση', () => {
  const p = syllogiPlaisiou({ apo: '3d', orofos: '5ΟΣ', perioxes: PERIOXES, simeio2d: { x: 8, y: 8 }, feats3d: FEATS, thesi3d: [5, 15, -5],
    stoixeia: [FEATS[0], FEATS[1], null], eggrafo: null, ekdosi: 45 });
  assert.equal(p.xoros, 'A-ME-5.02 · ΙΔΙΟΚΤΗΣΙΑ_Α', 'ίδιος χώρος από κάτοψη και 3D: μία φορά');
  assert.deepEqual(p.simeio, { x: 5, y: 15, z: -5 });
  assert.deepEqual(p.stoixeia.map(s => s.onoma), ['ΠΑΤΗΜΑ_5_04', 'ΣΚΑΛΑ_Α']);
  assert.equal(p.anatheorisi, null);
  assert.equal(p.ekdosi, '45');
  assert.equal(protinomenosTitlos(p), '5ΟΣ · A-ME-5.02 · Δάπεδο');
  assert.equal(syllogiPlaisiou({ apo: 'άλλο' }), null, 'άγνωστη προέλευση');
});

test('egkyroPlaisio: ταυτοδύναμο, κόβει τα μακριά, καθαρίζει χαρακτήρες ελέγχου, όριο στοιχείων', () => {
  const p = egkyroPlaisio({ apo: '3d', orofos: 'x'.repeat(500), xoros: 'A\nB\tC', stoixeia: Array.from({ length: 50 }, (_, i) => ({ onoma: `Σ${i}`, klasi: 'IfcWall' })),
    anatheorisi: 7, ekdosi: { v: 1 }, simeio: { x: 'a', y: 1 }, allo: 'φεύγει' });
  assert.equal(p.orofos.length, ORIA.orofos);
  assert.equal(p.xoros, 'A B C');
  assert.equal(p.stoixeia.length, ORIA.stoixeia);
  assert.equal(p.anatheorisi, '7');
  assert.equal(p.ekdosi, null);
  assert.equal(p.simeio, null);
  assert.equal('allo' in p, false);
  assert.deepEqual(egkyroPlaisio(p), p);
  assert.equal(egkyroPlaisio({ orofos: '5' }), null, 'χωρίς apo');
  assert.equal(egkyroPlaisio('κείμενο'), null);
});

test('katigoria / protinomenosTitlos: PredefinedType πρώτα, μετά κλάση, μετά όνομα· κενό αν δεν ξέρουμε τίποτα', () => {
  assert.equal(katigoria('IfcCovering.FLOORING'), 'Δάπεδο');
  assert.equal(katigoria('IfcCovering.USERDEFINED'), 'Επένδυση');
  assert.equal(katigoria('IfcStair'), 'Σκάλα');
  assert.equal(katigoria('IfcΚάτι'), null);
  assert.equal(protinomenosTitlos({ apo: '3d', stoixeia: [{ klasi: 'IfcFoo', onoma: 'ΚΟΥΤΙ' }] }), 'ΚΟΥΤΙ');
  assert.equal(protinomenosTitlos({ apo: 'katopsi' }), '');
  assert.equal(protinomenosTitlos(null), '');
  assert.ok(protinomenosTitlos({ apo: 'katopsi', orofos: 'Ο'.repeat(40), xoros: 'Χ'.repeat(160), stoixeia: [{ onoma: 'Σ'.repeat(120) }] }).length <= 200);
});

test('grammesPlaisiou / syntomoPlaisio / keimenoSimeiou: κείμενα για φόρμα, issue, Telegram', () => {
  const p = { apo: 'katopsi', orofos: '5ΟΣ', xoros: 'A-ME-5.02 · ΣΚ-1', stoixeia: [{ gid: G1, klasi: 'IfcCovering', onoma: 'ΠΑΤΗΜΑ_5_04' }],
    anatheorisi: 'P05', ekdosi: '45.22.0', simeio: { x: 12.345, y: -3.21 } };
  assert.deepEqual(grammesPlaisiou(p), [
    { k: 'Όροφος', v: '5ΟΣ' }, { k: 'Χώρος', v: 'A-ME-5.02 · ΣΚ-1' }, { k: 'Στοιχείο', v: 'IfcCovering · ΠΑΤΗΜΑ_5_04' },
    { k: 'Μοντέλο · σελίδα', v: 'P05 · 45.22.0' }, { k: 'Προέλευση', v: 'Κάτοψη · x 12,35 · y −3,21 μ.' },
  ]);
  assert.equal(syntomoPlaisio(p), '5ΟΣ · A-ME-5.02 · ΣΚ-1 · IfcCovering · ΠΑΤΗΜΑ_5_04 · P05 · 45.22.0 · Κάτοψη');
  assert.equal(keimenoSimeiou({ x: 1, y: 2, z: 3 }, '3d'), 'x 1,00 · y 2,00 · z 3,00 μ. (άξονες 3D)');
  const polla = { apo: '3d', stoixeia: [{ gid: G1 }, { klasi: 'IfcWall' }, { onoma: 'Α' }, { onoma: 'Β' }, { onoma: 'Γ' }] };
  assert.deepEqual(grammesPlaisiou(polla), [{ k: 'Στοιχεία', v: `${G1}; IfcWall; Α (+2 ακόμη)` }, { k: 'Προέλευση', v: '3D' }]);
  assert.equal(syntomoPlaisio(polla), `${G1} (+4) · 3D`);
  assert.deepEqual(grammesPlaisiou(null), []);
  assert.equal(syntomoPlaisio(undefined), '');
});

// ψεύτικο document: αρκετό για dlPlaisiou και syzitisiUI
function psevtikoDoc() {
  const doc = {
    createElement(tag) {
      const e = { tag, children: [], dataset: {}, attrs: {}, listeners: {}, className: '', textContent: '', disabled: false, value: '', ownerDocument: doc,
        setAttribute(k, v) { this.attrs[k] = v; }, append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children = c; },
        addEventListener(t, f) { this.listeners[t] = f; }, remove() {}, focus() {},
        get lastElementChild() { return this.children[this.children.length - 1]; } };
      return e;
    },
  };
  return doc;
}
const dig = (n, f, out = []) => { if (f(n)) out.push(n); (n.children ?? []).forEach(c => typeof c === 'object' && dig(c, f, out)); return out; };

test('dlPlaisiou: <dl> μόνο για ανάγνωση, textContent (ποτέ HTML), null χωρίς πλαίσιο', () => {
  const doc = psevtikoDoc();
  const dl = dlPlaisiou(doc, { apo: 'katopsi', orofos: '<b>5</b>' });
  assert.equal(dl.tag, 'dl');
  assert.equal(dl.className, 'v3-plaisio');
  assert.deepEqual(dl.children.map(c => [c.tag, c.textContent]), [['dt', 'Όροφος'], ['dd', '<b>5</b>'], ['dt', 'Προέλευση'], ['dd', 'Κάτοψη · σημείο']], 'ΘΕΜ-ΠΙΝΕΖΑ: κάτοψη χωρίς στοιχείο = σημείο');
  assert.equal(dlPlaisiou(doc, null), null);
});

const opsi = () => ({
  v: 1, onoma: 'Θέμα', gramma: null, orofos: '5', leitourgia: 'upto',
  tomi: { orizontia: true, ypsos: 1.2, anapodiOrizontias: false, katheti: null, metra: null, anapodi: false, kouti: null },
  oria: { min: [0, 0, 0], max: [10, 3, 10] }, apostasi_stoxou: 12,
  bcf: {
    orthogonal_camera: { camera_view_point: { x: 1, y: -2, z: 3 }, camera_direction: { x: 0, y: 0, z: -1 }, camera_up_vector: { x: 0, y: 1, z: 0 }, view_to_world_scale: 8, aspect_ratio: 1.5 },
    clipping_planes: [], components: { visibility: { default_visibility: true, exceptions: [] } },
  },
});
const PLAISIO = { apo: 'katopsi', orofos: '5ΟΣ', xoros: 'A-ME-5.02 · ΣΚ-1', stoixeia: [], anatheorisi: 'P05', ekdosi: '45.22.0', simeio: { x: 3, y: 3 } };
const neo = (a = {}) => themaDiorthosis({ titlos: '5ΟΣ · A-ME-5.02 · Σκάλα', stoixeia: [], katopsi: { x: 3, y: 3, orofos: '5' }, opsi: opsi(),
  syggrafeas: 'Δοκιμή', ypefthynos: 'Α', guid: '00000001-5d4a-4b6f-9a7e-0c1d2e3f4a5b', guidOpsis: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a',
  dimiourgia: '2026-12-21T10:00:00.000Z', ...a });

test('themaDiorthosis / egkyroThema3d: το πλαίσιο μένει μέσα στο θέμα· άκυρο πλαίσιο φεύγει χωρίς να χαθεί το θέμα', () => {
  const t = neo({ plaisio: PLAISIO });
  assert.deepEqual(t.plaisio, { v: 1, ...PLAISIO });
  assert.deepEqual(egkyroThema3d(t), t);
  const xoris = neo();
  assert.equal('plaisio' in xoris, false, 'παλιά θέματα: κανένα νέο κλειδί');
  const akyro = egkyroThema3d({ ...t, plaisio: { apo: 'πουθενά' } });
  assert.ok(akyro, 'το θέμα περνά');
  assert.equal('plaisio' in akyro, false);
});

test('βάση: το πλαίσιο ταξιδεύει μέσα στο json (κανένα νέο παιδί της εγγραφής: οι κανόνες δεν αλλάζουν)', () => {
  const e = eggrafiApoThema(neo({ plaisio: PLAISIO }), 'uid1');
  assert.deepEqual(Object.keys(e).sort(), ['json', 'katastasi', 'uid', 'ypefthynos']);
  assert.deepEqual(JSON.parse(e.json).plaisio, { v: 1, ...PLAISIO });
  assert.deepEqual(themaApoEggrafi('00000001-5d4a-4b6f-9a7e-0c1d2e3f4a5b', e).plaisio, { v: 1, ...PLAISIO });
});

test('syzitisiUI: το πλαίσιο του θέματος φαίνεται πάνω από τα σχόλια, μόνο για ανάγνωση', () => {
  const doc = psevtikoDoc(), doxeio = doc.createElement('div');
  const ui = syzitisiUI(doxeio, { syggrafeas: 'Δοκιμή' });
  const dls = () => dig(doxeio, n => n.tag === 'dl');
  assert.equal(dls().length, 0);
  ui.ananeosi(neo({ plaisio: PLAISIO }));
  assert.equal(dls().length, 1);
  assert.ok(dig(dls()[0], n => n.tag === 'dd' && n.textContent === 'A-ME-5.02 · ΣΚ-1').length);
  ui.ananeosi(neo());
  assert.equal(dls().length, 0, 'θέμα χωρίς πλαίσιο: τίποτα');
});
