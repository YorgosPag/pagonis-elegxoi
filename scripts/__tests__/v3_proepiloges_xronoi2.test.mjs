// ADR-01 σημ. 5: χρόνοι σημαδιών, λίστας θεμάτων, κοντινών κουφωμάτων, ανελκυστήρα και μετρητή καρέ = παράμετροι με
// προεπιλογή· οι παλιές σταθερές μένουν ψευδώνυμα. Ψεύτικο ctx, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const S = await import('../../public/v3/simeia_3d.js');
const L = await import('../../public/v3/lista_thematon.js');
const K = await import('../../public/v3/koufomata3d.js');
const A = await import('../../public/v3/anelkystiras.js');
const { apodosi, PROEPILOGES_APODOSIS } = await import('../../public/v3/apodosi.js');

test('προεπιλογές: παγωμένες, ίδιες τιμές με πριν, οι παλιές σταθερές ψευδώνυμα', () => {
  for (const [o, tim] of [
    [S.PROEPILOGES_SIMEION_3D, { simeiaMs: 40 }],
    [L.PROEPILOGES_LISTAS_THEMATON, { xronosAnairesis: 10000 }],
    [K.PROEPILOGES_KOUFOMATON_3D, { megistoKonta: 60, megistoKontaElafria: 20 }],
    [A.PROEPILOGES_ANELKYSTIRA, { msAnaOrofo: 2500 }],
    [PROEPILOGES_APODOSIS, { parathyroMs: 1500, synexeiaMs: 120, stopMs: 300 }],
  ]) {
    assert.ok(Object.isFrozen(o));
    assert.deepEqual({ ...o }, tim);
  }
  assert.equal(S.SIMEIA_MS, S.PROEPILOGES_SIMEION_3D.simeiaMs);
  assert.equal(L.XRONOS_ANAIRESIS, L.PROEPILOGES_LISTAS_THEMATON.xronosAnairesis);
  assert.equal(A.MS_ANA_OROFO, A.PROEPILOGES_ANELKYSTIRA.msAnaOrofo);
});

function metritis(parametroi) {
  const gegonota = [];
  const ctx = {
    parametroi, renderer: {}, orofos: '1', leitourgia: 'all', info: { calls: 1, triangles: 3 },
    ev: { emit: (t, x) => gegonota.push([t, x]) }, emfanisi: { efarmogi() {} },
    oratotitaEpipedon() {}, megethos() {}, zitaSxediasi() {},
  };
  const a = apodosi(ctx);
  // 120 καρέ ανά 16 ms (≈ 62 καρέ/″: ούτε ελαφριά λειτουργία ούτε σβήσιμο ακμών)
  const trexe = () => { for (let i = 0; i < 120; i++) a.katagrafi(1000 + 16 * i, 2); };
  const metriseis = () => gegonota.filter(([t]) => t === 'apodosi').length;
  return { ctx, a, trexe, metriseis };
}

test('μετρητής: synexeiaMs = ως πόσα ms δύο καρέ μετρούν ως συνεχής κίνηση', () => {
  const m = metritis(), m2 = metritis({ synexeiaMs: 10 });
  m.trexe(); m2.trexe();
  assert.ok(m.metriseis() > 0, 'προεπιλογή: η κίνηση μετριέται');
  assert.equal(m2.metriseis(), 0, 'κάθε καρέ ως νέα αρχή: καμία μέτρηση');
  m.a.katastrofi(); m2.a.katastrofi();
});

test('μετρητής: parathyroMs = πόσα ms κρατά το παράθυρο της μέτρησης', () => {
  const m = metritis({ parathyroMs: 200 });
  m.trexe();
  assert.equal(m.metriseis(), 0, 'παράθυρο 200 ms: λιγότερα από 20 καρέ, καμία μέτρηση');
  m.a.katastrofi();
});

test('μετρητής: stopMs = μετά από πόση ακινησία ξαναμπαίνουν οι ακμές', async () => {
  for (const [p, ksana] of [[undefined, false], [{ stopMs: 10 }, true]]) {
    const m = metritis(p);
    m.trexe(); m.ctx.xorisAkmes = true;
    await new Promise(r => setTimeout(r, 60));
    assert.equal(m.ctx.xorisAkmes, !ksana, `παράμετροι ${JSON.stringify(p)}`);
    m.a.katastrofi();
  }
});
