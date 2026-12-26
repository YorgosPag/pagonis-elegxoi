// ΚΙΝ-02: στο 3D του IFC η σελίδα μελέτης κρύβει το «Άνοιγμα φύλλων» (#opn). Τα έπιπλα των στρώσεων (ντουλάπια, συρτάρια,
// πόρτες συσκευών: OPN) κινούνται από την ομάδα «Έπιπλα» (#kinEpipla), με τον ίδιο ελεγκτή ανοίγματος (ANG), όχι δεύτερο.
import './v3_three.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { syndeseKiniseis, mazi } from '../../public/v3/kiniseis_ui.js';
import { elegktisAnoigmatos, kinisiStroseon } from '../../public/v3/anoigma_fyllon.js';
const THREE = await import('three');

const stoixeio = (tag, props = {}) => ({
  tag, hidden: true, disabled: false, textContent: '', dataset: {}, attrs: {}, paidia: [], parentNode: null,
  setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; },
  replaceChildren(...l) { this.paidia = l; }, insertBefore() {}, remove() {}, append() {},
  ...props,
});
const doc = { createElement: tag => stoixeio(tag) };
const omada = () => {
  const koumpia = ['0', '0.5', '1'].map(t => stoixeio('button', { dataset: { t } }));
  const r = stoixeio('input', { value: '0' });
  const summary = stoixeio('summary'), ul = stoixeio('ul');
  const d = stoixeio('details', { querySelector: s => (s === 'summary' ? summary : ul) });
  return stoixeio('div', { ownerDocument: doc, koumpia, r, d,
    querySelector: s => (s === 'input' ? r : d), querySelectorAll: () => koumpia });
};
/** Ελεγκτής επίπλων του IFC (όπως το epiplaOrofon), με `plithos` κινητά. */
const ifc = (plithos = 0) => {
  const c = { t: 0, klisis: [] };
  return Object.assign(c, {
    pros(t) { c.klisis.push(t); c.t = t; }, stoxos: () => c.t, metaXtisimo() {}, choris: () => [], plithos: () => plithos,
  });
};
/** Ένα συρτάρι της μελέτης (κινητό του OPN): μετατόπιση κατά v. Το arthroseis.js γράφει στο position. */
const syrtari = () => ({ o: new THREE.Object3D(), k: 'pos', v: { x: 0.4, y: 0, z: 0 } });
async function selida({ plithosIfc = 0, kinita = [syrtari()] } = {}) {
  const epipla = omada(), dd = { ...doc, querySelector: s => ({ '#kinEpipla': epipla })[s] ?? null };
  const v3 = { on() {}, off() {}, sxediase() { v3.sxedia++; }, sxedia: 0 };
  const cE = ifc(plithosIfc), ang = elegktisAnoigmatos({ kinita });
  const moduls = Promise.resolve([{ skiastraOrofon: () => null }, { epiplaOrofon: () => cE }]);
  await syndeseKiniseis('THREE', v3, dd, { raf: () => {}, meiomeni: () => true, moduls, zones: Promise.resolve(null),
    epiplaStroseon: { elegktis: ang, kinita } });
  return { epipla, cE, ang, kinita, v3 };
}

test('3D του IFC χωρίς έπιπλα στο IFC, με έπιπλα μόνο στις στρώσεις: η ομάδα «Έπιπλα» φαίνεται και τα ανοίγει', async () => {
  const { epipla, ang, v3 } = await selida();
  assert.equal(epipla.hidden, false, 'το άνοιγμα δεν χάνεται');
  assert.ok(epipla.koumpia.every(b => !b.disabled));
  epipla.koumpia[2].onclick();   // 100 %
  assert.equal(ang.stoxos, 1);
  assert.equal(ang.proodos, 1, 'μειωμένη κίνηση: αμέσως');
  assert.ok(v3.sxedia > 0, 'ξανασχεδιάζει το 3D');
  assert.equal(epipla.koumpia[2].attrs['aria-pressed'], 'true');
  epipla.koumpia[1].onclick();   // 50 %
  assert.equal(ang.stoxos, 0.5);
});

test('έπιπλα και στο IFC και στις στρώσεις: η ίδια ομάδα κινεί και τα δύο', async () => {
  const { epipla, cE, ang } = await selida({ plithosIfc: 3 });
  epipla.r.value = '100'; epipla.r.oninput();
  assert.deepEqual(cE.klisis, [1]);
  assert.equal(ang.stoxos, 1);
});

test('χωρίς τίποτα να κινηθεί (ούτε IFC ούτε στρώσεις) η ομάδα μένει κρυφή', async () => {
  const { epipla } = await selida({ kinita: [] });
  assert.equal(epipla.hidden, true);
});

test('σελίδα χωρίς έπιπλα στρώσεων (ΕΛΕΓΧΟΙ): μόνο ο ελεγκτής του IFC, όπως πριν', async () => {
  const epipla = omada(), dd = { ...doc, querySelector: s => ({ '#kinEpipla': epipla })[s] ?? null };
  const cE = ifc(0);
  await syndeseKiniseis('THREE', { on() {}, off() {} }, dd, { raf: () => {}, meiomeni: () => true, zones: Promise.resolve(null),
    moduls: Promise.resolve([{ skiastraOrofon: () => null }, { epiplaOrofon: () => cE }]) });
  assert.equal(epipla.hidden, true);
});

test('mazi: κοινή θέση μόνο όταν συμφωνούν όσοι έχουν στοιχεία· αλλιώς μικτή με εύρος', () => {
  const a = ifc(2), b = ifc(1), keno = ifc(0);
  assert.equal(mazi(a, null), a, 'ένας ελεγκτής μένει ως έχει');
  const m = mazi(a, b, keno);
  m.pros(0.5);
  assert.equal(m.stoxos(), 0.5);
  b.t = 1; keno.t = 0;
  assert.equal(m.stoxos(), null);
  assert.deepEqual(m.evros(), { min: 0.5, max: 1, mesi: 0.75 });
  assert.equal(m.plithos(), 3);
});

test('kinisiStroseon: με raf ο βρόχος φτάνει στον στόχο και σταματά· ένας βρόχος για πολλά πατήματα', () => {
  const kinita = [syrtari()], ang = elegktisAnoigmatos({ kinita });
  const oura = [];
  let sx = 0;
  const k = kinisiStroseon({ elegktis: ang, kinita, raf: f => oura.push(f), sxediase: () => sx++ });
  k.pros(1); k.pros(1);
  assert.equal(oura.length, 1, 'ένας βρόχος');
  let tora = 0;
  while (oura.length && tora < 5000) { tora += 50; oura.shift()(tora); }
  assert.equal(ang.proodos, 1);
  assert.equal(oura.length, 0, 'σταματά στον στόχο');
  assert.ok(sx > 0);
  assert.ok(Math.abs(kinita[0].o.position.x - 0.4) < 1e-9, 'το συρτάρι βγήκε όλο');
  assert.equal(k.plithos(), 1);
  assert.deepEqual(k.choris(), []);
});

test('meleti.html: η σελίδα δίνει στα «Έπιπλα» τον ίδιο ελεγκτή ανοίγματος (ANG) και τα κινητά των στρώσεων (OPN)', () => {
  const selida = readFileSync(new URL('../../public/meleti.html', import.meta.url), 'utf8');
  assert.ok(selida.includes("K.syndeseKiniseis(T,v3,document,{epiplaStroseon:a?{elegktis:a,kinita:OPN}:null})"));
  assert.ok(selida.includes('ANG_P.then(a=>K.syndeseKiniseis('), 'ο ίδιος ελεγκτής με το #opn, όχι δεύτερος');
});
