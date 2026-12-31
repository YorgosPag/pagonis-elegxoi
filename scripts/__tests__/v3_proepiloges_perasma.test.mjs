// ADR-01 σημ. 5: οι χρόνοι και το κατώφλι αφής του περάσματος στο 3D είναι παράμετροι με προεπιλογή (ίδιες τιμές με
// πριν)· κάθε παράμετρος αλλάζει τη συμπεριφορά. Ψεύτικο ctx και ελάχιστο ψεύτικο DOM, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { perasma, PROEPILOGES_PERASMATOS, INFO_MS, PIESI_MS } = await import('../../public/v3/perasma.js');
const katopsis = await import('../../public/v3/perasma_katopsis.js');

const yp = ms => new Promise(r => setTimeout(r, ms));

function neoCtx(parametroi) {
  const ak = new AbortController();
  const stoixeio = () => Object.assign(new EventTarget(), {
    hidden: false, textContent: '', className: '', style: {}, attrs: {}, paidia: [],
    setAttribute(k, v) { this.attrs[k] = String(v); }, append(...c) { this.paidia.push(...c); }, remove() {},
  });
  const egg = Object.assign(new EventTarget(), { activeElement: null, createElement: stoixeio });
  const goneas = stoixeio();
  const canvas = Object.assign(new EventTarget(), { ownerDocument: egg, parentElement: goneas, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  const r = { id: '1', feats: [{ n: 'Τοίχος', kod: 'Τ1', gid: 'w' }], group: { visible: true }, kat: { get: () => false, set() {} } };
  const ctx = {
    canvas, signal: ak.signal, r: {}, FL: new Map([['1', r]]), orofos: '1', parametroi,
    ev: { emit() {}, on: () => () => {} },
    flo: id => ({ id, onoma: `Όροφος ${id}` }), zitaSxediasi() {}, ndc: () => null, oratoi: () => ['1'],
    aktina: () => [{ k: '1#0', orofos: '1', id: 0, simeio: null }],
  };
  let aktines = 0;
  const { aktina } = ctx;
  ctx.aktina = (...a) => { aktines++; return aktina(...a); };
  ctx.perasma = perasma(ctx);
  const pointer = (t, x, y, mod = {}) => canvas.dispatchEvent(Object.assign(new Event(t), { isPrimary: true, pointerId: 1, button: 0, buttons: 0, pointerType: 'mouse', clientX: x, clientY: y, ...mod }));
  const info = () => goneas.paidia.find(p => p.className.includes('v3-perasma-info'));
  return { ctx, aktines: () => aktines, pointer, info, telos: () => { ctx.perasma.katastrofi?.(); ak.abort(); } };
}

test('προεπιλογές: παγωμένες, ίδιες τιμές με πριν, οι παλιές σταθερές ψευδώνυμα', () => {
  assert.ok(Object.isFrozen(PROEPILOGES_PERASMATOS));
  assert.deepEqual({ ...PROEPILOGES_PERASMATOS }, { infoMs: 400, piesiMs: 500, piesiPx: 8, perasmaElafriasMs: 250 });
  assert.equal(INFO_MS, PROEPILOGES_PERASMATOS.infoMs);
  assert.equal(PIESI_MS, PROEPILOGES_PERASMATOS.piesiMs);
  assert.equal(katopsis.INFO_MS, INFO_MS, 'κάτοψη και 3D: ίδια ακινησία πριν από την ετικέτα');
});

test('infoMs: η ετικέτα στοιχείου βγαίνει μετά από τόση ακινησία', async () => {
  for (const [p, fainetai] of [[undefined, false], [{ infoMs: 20 }, true]]) {
    const t = neoCtx(p);
    t.pointer('pointerenter', 10, 10); t.pointer('pointermove', 10, 10);
    await yp(120);
    assert.equal(t.info().hidden, !fainetai, `παράμετροι ${JSON.stringify(p)}`);
    t.telos();
  }
});

test('«Ποιότητα 3D: Ελαφριά»: όσο κινείται το ποντίκι καμία ακτίνα, και μία όταν σταθεί', async () => {
  const metra = async katigoria => {
    const t = neoCtx({ perasmaElafriasMs: 600 });
    t.ctx.poiotita3d = { katigoria };
    for (let i = 0; i < 12; i++) { t.pointer('pointermove', 10 + i, 10); await yp(20); }
    const stinKinisi = t.aktines();
    await yp(1000);
    t.telos();
    return [stinKinisi, t.aktines()];
  };
  assert.deepEqual(await metra('elafria'), [0, 1]);
  assert.ok((await metra('kanoniki'))[0] > 0);
});

test('piesiMs: το παρατεταμένο άγγιγμα δείχνει την ετικέτα μετά από τόσο χρόνο', async () => {
  for (const [p, fainetai] of [[undefined, false], [{ piesiMs: 20 }, true]]) {
    const t = neoCtx(p);
    t.pointer('pointerdown', 10, 10, { pointerType: 'touch' });
    await yp(120);
    assert.equal(t.info().hidden, !fainetai, `παράμετροι ${JSON.stringify(p)}`);
    t.telos();
  }
});

test('piesiPx: μετακίνηση ως τόσα px μένει παρατεταμένο άγγιγμα, πιο πολύ = σύρσιμο', async () => {
  for (const [p, fainetai] of [[{ piesiMs: 20 }, false], [{ piesiMs: 20, piesiPx: 20 }, true]]) {
    const t = neoCtx(p);
    t.pointer('pointerdown', 10, 10, { pointerType: 'touch' });
    t.pointer('pointermove', 22, 10, { pointerType: 'touch' });   // 12 px
    await yp(120);
    assert.equal(t.info().hidden, !fainetai, `παράμετροι ${JSON.stringify(p)}`);
    t.telos();
  }
});
