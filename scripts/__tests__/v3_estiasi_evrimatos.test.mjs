// ΣΥΓΚΡ-01 (#557): λίστα «Έλεγχος επίπλωσης» με χρώμα ανά σοβαρότητα (κοινή παλέτα) και κλικ → εστίαση στο 3D
// (κάμερα, στοιχεία Α / Β, δείκτης), ξανά κλικ ή Esc καθαρίζει. Αληθινό three (vendor), ψεύτικος v3 και ψεύτικο DOM.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from '../../public/v3/vendor/three/build/three.module.min.js';
import { PALETA_SOVAROTITAS, XROMATA_SYGKROUSIS, cssPaletas, cssSovarotitas, xromaEidous, xromaStoixeiou } from '../../public/v3/paleta_sovarotitas.js';
import { SOVAROTITES } from '../../public/v3/themata.js';
import {
  ELAXISTO_EK, deseEsc, elegktisEvrimaton, estiasiEvrimatos3d, kameraEstiasis, koutiStoixeiou, simeioEvrimatos, xromatiseLista,
} from '../../public/v3/estiasi_evrimatos.js';
import { plaisioMeleti3d } from '../../public/v3/meleti3d_selida.js';

const tetr = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// ΣΤ-Λ3 (κολόνα) με ντουλάπα που μπαίνει 20 εκ. μέσα της: η τομή είναι [100..120] × [0..40]
const NTOULAPA = { n: 'ΝΤΟΥΛΑΠΑ_1', polys: [tetr(0, 0, 120, 60)], y0: 0, y1: 240 };
const KOLONA = { n: 'ΣΤ-Λ3', polys: [tetr(100, -20, 140, 40)], y0: 0, y1: 300 };
const SYGKROUSI = { k: 'ΣΥΓΚΡΟΥΣΗ', t: 'ΝΤΟΥΛΑΠΑ_1 μέσα στο ΣΤ-Λ3', refs: [NTOULAPA, KOLONA] };
const PLAISIO = { x0: 10, y0: 20, k: 100, stathmi: 6 };

// σχετική φωτεινότητα / αντίθεση WCAG 2.2
const fos = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const antithesi = (a, b) => { const [x, y] = [fos(a), fos(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('παλέτα: κάθε σοβαρότητα του BCF έχει χρώμα, με αντίθεση ≥ 4.5:1 σε ανοιχτό και σκοτεινό φόντο της σελίδας', () => {
  assert.deepEqual(Object.keys(PALETA_SOVAROTITAS), [...SOVAROTITES]);
  for (const s of SOVAROTITES) {
    const p = PALETA_SOVAROTITAS[s];
    for (const f of ['#ffffff', '#eef3f7', '#ffe0b2']) assert.ok(antithesi(p.fos, f) >= 4.5, `${s} σε ${f}`);
    for (const f of ['#071a2e', '#5a3412']) assert.ok(antithesi(p.skotadi, f) >= 4.5, `${s} σε ${f}`);
    assert.equal(cssSovarotitas(s), `light-dark(${p.fos},${p.skotadi})`);
  }
  assert.equal(cssSovarotitas('άγνωστο'), null);
  assert.match(cssPaletas(), /^--v3-sov-0:light-dark\(#b71c1c,#ff8a80\);--v3-sov-1:/);
});

test('παλέτα: σύγκρουση = κόκκινο (Κρίσιμο), προσοχή = πορτοκαλί (Σημαντικό), θέμα μοντέλου = Μικρό· στοιχεία Α / Β διαφορετικά', () => {
  assert.equal(xromaEidous('ΣΥΓΚΡΟΥΣΗ').sovarotita, 'Κρίσιμο');
  assert.equal(xromaEidous('ΣΥΓΚΡΟΥΣΗ').gemisma, PALETA_SOVAROTITAS['Κρίσιμο'].gemisma);
  assert.equal(xromaEidous('ΠΡΟΣΟΧΗ').sovarotita, 'Σημαντικό');
  assert.equal(xromaEidous('ΘΕΜΑ').sovarotita, 'Μικρό');
  assert.equal(xromaEidous('INFO'), null);
  assert.notEqual(xromaStoixeiou(0), xromaStoixeiou(1));
  assert.equal(xromaStoixeiou(0), XROMATA_SYGKROUSIS.a);
  assert.equal(xromaStoixeiou(2), XROMATA_SYGKROUSIS.a);
});

test('σημείο σύγκρουσης: κέντρο της τομής των δύο κουτιών· χωρίς τομή το μέσο του κενού· ένα στοιχείο το κέντρο του', () => {
  assert.deepEqual(koutiStoixeiou(NTOULAPA), [0, 0, 120, 60, 0, 240]);
  assert.deepEqual(koutiStoixeiou({ polys: [tetr(0, 0, 10, 10)] }), [0, 0, 10, 10, 0, 100], 'χωρίς ύψος: 0–100 εκ. όπως η σελίδα');
  assert.equal(koutiStoixeiou({ polys: [] }), null);
  const s = simeioEvrimatos(SYGKROUSI.refs);
  assert.deepEqual(s, { simeio: [110, 20, 120], kouti: [0, -20, 140, 60, 0, 300], temnontai: true });
  const xoria = simeioEvrimatos([{ polys: [tetr(0, 0, 50, 50)] }, { polys: [tetr(80, 0, 100, 50)] }]);
  assert.equal(xoria.temnontai, false);
  assert.deepEqual(xoria.simeio, [65, 25, 50], 'στο μέσο του κενού 50–80');
  assert.deepEqual(simeioEvrimatos([NTOULAPA]).simeio, [60, 30, 120]);
  assert.equal(simeioEvrimatos([]), null);
  assert.equal(simeioEvrimatos(undefined), null);
});

test('κάμερα: στόχος στο κέντρο του κουτιού (μ. του v3), ίδια κατεύθυνση ματιάς με ελάχιστη ανύψωση, απόσταση από το μέγεθος', () => {
  const kouti = [0, -20, 140, 60, 0, 300];
  const k = kameraEstiasis({ kouti, plaisio: PLAISIO, katastasi: { thesi: [20, 6, 0], stoxos: [10, 6, 0] } });
  assert.deepEqual(k.stoxos, [10.7, 7.5, -20.2]);
  assert.equal(k.provoli, 'prooptiki');
  const u = k.thesi.map((v, i) => v - k.stoxos[i]);
  const d = Math.hypot(...u);
  assert.ok(Math.abs(d - (3 * 1.9 + 1.7)) < 1e-9, `απόσταση ${d}`);
  assert.ok(u[0] > 0 && u[1] > 0, 'από την πλευρά της τωρινής ματιάς, από πάνω');
  assert.ok(Math.abs(u[2]) < 1e-9);
  const mikro = kameraEstiasis({ kouti: [0, 0, 1, 1, 0, 1], plaisio: PLAISIO });
  const dm = Math.hypot(...mikro.thesi.map((v, i) => v - mikro.stoxos[i]));
  assert.ok(Math.abs(dm - (ELAXISTO_EK / 100 * 1.9 + 1.7)) < 1e-9, 'μικρό εύρημα: ελάχιστο μέγεθος');
  assert.equal(kameraEstiasis({ kouti: null, plaisio: PLAISIO }), null);
});

function psevtikoKoumpi() {
  const attrs = {};
  return { style: {}, dataset: {}, attrs, setAttribute: (k, v) => { attrs[k] = String(v); } };
}

test('λίστα: συγκρούσεις κόκκινες, «προσοχή» πορτοκαλί, από την παλέτα· η σοβαρότητα και στην προσβάσιμη περιγραφή', () => {
  const k = [psevtikoKoumpi(), psevtikoKoumpi(), psevtikoKoumpi()];
  assert.equal(xromatiseLista(k, ['ΣΥΓΚΡΟΥΣΗ', 'ΠΡΟΣΟΧΗ', 'INFO']), 2);
  assert.equal(k[0].dataset.sovarotita, 'Κρίσιμο');
  assert.equal(k[0].style.color, cssSovarotitas('Κρίσιμο'));
  assert.match(k[0].style.boxShadow, /^inset 4px 0 0 light-dark\(#b71c1c/);
  assert.equal(k[0].attrs['aria-description'], 'Σύγκρουση · Κρίσιμο');
  assert.equal(k[1].style.color, cssSovarotitas('Σημαντικό'));
  assert.equal(k[2].style.color, undefined, 'άγνωστο είδος: χωρίς χρώμα');
  const k2 = [psevtikoKoumpi()];
  assert.equal(xromatiseLista(k2, (b, j) => ['ΘΕΜΑ'][j]), 1, 'το είδος και από συνάρτηση');
  assert.equal(k2[0].dataset.sovarotita, 'Μικρό');
});

test('εναλλαγή: κλικ δείχνει, ξανά κλικ στο ίδιο καθαρίζει, άλλο εύρημα αλλάζει, Esc καθαρίζει μόνο όταν υπάρχει ενεργό', () => {
  const log = [];
  const e = elegktisEvrimaton({ deixe: j => log.push(['deixe', j]), katharise: () => log.push(['katharise']) });
  assert.equal(e.patise(2), 2);
  assert.equal(e.patise(3), 3);
  assert.equal(e.patise(3), null);
  assert.equal(e.energo, null);
  assert.deepEqual(log.splice(0), [['deixe', 2], ['deixe', 3], ['katharise']]);
  const akroates = {};
  const doc = { addEventListener: (t, f) => { akroates[t] = f; }, removeEventListener: t => { delete akroates[t]; } };
  const xe = deseEsc(doc, e);
  const pliktro = (key, extra = {}) => akroates.keydown({ key, defaultPrevented: false, target: { tagName: 'CANVAS' }, ...extra });
  pliktro('Escape');
  assert.deepEqual(log.splice(0), [], 'χωρίς ενεργό: το Esc μένει της σελίδας');
  e.patise(0); log.length = 0;
  pliktro('Enter');
  pliktro('Escape', { target: { tagName: 'INPUT' } });
  pliktro('Escape', { defaultPrevented: true });
  assert.deepEqual(log.splice(0), [], 'σε πεδίο φόρμας ή όταν το πήρε κάτι άλλο: τίποτα');
  pliktro('Escape');
  assert.deepEqual(log.splice(0), [['katharise']]);
  assert.equal(e.energo, null);
  xe();
  assert.equal(akroates.keydown, undefined);
});

function psevtikosV3(log) {
  return {
    kamera: { orise: o => log.push(['orise', o]), katastasi: () => ({ thesi: [0, 20, 30], stoxos: [0, 6, 0] }) },
    sxediase: () => log.push(['sxediase']),
  };
}
const xromataMeshes = g => { const x = []; g.traverse(o => { if (o.isMesh && o.parent === g) x.push(o.material.color.getHex()); }); return x; };

test('3D: δύο στοιχεία με χρώμα Α / Β, δείκτης στο σημείο, κάμερα στο σημείο· καθαρισμός αφαιρεί τα πάντα', () => {
  const log = [], omada = new THREE.Group();
  const e = estiasiEvrimatos3d({ THREE, v3: psevtikosV3(log), plaisio: PLAISIO, omada });
  assert.equal(e.deixe(SYGKROUSI), true);
  const g = e.omada;
  assert.equal(g.parent, omada);
  assert.deepEqual(xromataMeshes(g), [XROMATA_SYGKROUSIS.a, XROMATA_SYGKROUSIS.b]);
  const pin = g.children.find(o => o.name === 'v3-deiktis-evrimatos');
  assert.deepEqual(pin.position.toArray(), [110, 120, -20], 'σημείο της τομής (εκ., z = −y)');
  assert.ok(g.children.every(o => o.material ? o.material.depthTest === false : true), 'φαίνεται και πίσω από τοίχους');
  const rc = new THREE.Raycaster(new THREE.Vector3(110, 500, -20), new THREE.Vector3(0, -1, 0));
  assert.deepEqual(rc.intersectObject(g, true), [], 'η επισήμανση δεν παίρνει το κλικ των στρώσεων');
  const [orise] = log.filter(l => l[0] === 'orise');
  assert.deepEqual(orise[1].stoxos, [10.7, 7.5, -20.2]);
  assert.equal(log.at(-1)[0], 'sxediase');
  e.katharise();
  assert.equal(omada.children.length, 0);
  assert.equal(e.omada, null);
  e.katharise();   // δεύτερο: τίποτα
});

test('3D: νέο εύρημα αντικαθιστά το προηγούμενο· ένα στοιχείο παίρνει το χρώμα της σοβαρότητας· χωρίς γεωμετρία false', () => {
  const omada = new THREE.Group();
  const e = estiasiEvrimatos3d({ THREE, v3: psevtikosV3([]), plaisio: PLAISIO, omada });
  e.deixe(SYGKROUSI);
  e.deixe({ k: 'ΠΡΟΣΟΧΗ', refs: [NTOULAPA] });
  assert.equal(omada.children.length, 1);
  assert.deepEqual(xromataMeshes(e.omada), [PALETA_SOVAROTITAS['Σημαντικό'].gemisma]);
  assert.equal(e.deixe({ k: 'ΠΡΟΣΟΧΗ', refs: [] }), false);
  assert.equal(omada.children.length, 0);
  assert.equal(estiasiEvrimatos3d({ THREE, v3: null, plaisio: PLAISIO, omada: null }).deixe(SYGKROUSI), false);
});

function psevtikoDoc() {
  const stoixeio = tag => ({
    tag, children: [], style: { cssText: '' }, dataset: {}, attrs: {}, hidden: false,
    append(...c) { this.children.push(...c); }, setAttribute(k, v) { this.attrs[k] = String(v); },
  });
  return { createElement: stoixeio };
}

test('σελίδα μελέτης: plaisioMeleti3d.evrima(f) δείχνει στο 3D των στρώσεων· evrima(null) καθαρίζει· πριν ανοίξει false', async () => {
  const log = [], doc = psevtikoDoc();
  let stroseis = null;
  const p = plaisioMeleti3d(doc, { goneas: doc.createElement('div'), kwd: 'X', themata: false,
    plaisio: { x0: 10, y0: 20, ana_metro: 100, stathmi: 6 }, three: async () => THREE,
    stroseis: ({ THREE: T }) => (stroseis = new T.Group()),
    anoixe: async () => ({ ok: true, v3: { ...psevtikosV3(log), stroseis: { vale: () => () => {} } }, xoroiFeats: [], euretirio: {} }) });
  assert.equal(p.evrima(SYGKROUSI), false, 'πριν ανοίξει: τίποτα');
  await p.deixe(true);
  assert.equal(p.evrima(SYGKROUSI), true);
  assert.equal(stroseis.children.at(-1).name, 'v3-estiasi-evrimatos');
  assert.ok(log.some(l => l[0] === 'orise'));
  assert.equal(p.evrima(null), true);
  assert.ok(!stroseis.children.some(o => o.name === 'v3-estiasi-evrimatos'));
});
