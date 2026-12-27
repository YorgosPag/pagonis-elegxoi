// Δοκιμές του montela_etoimasia.mjs (3D-ΜΕΣΑ-01): το GLB των χώρων (index.xoroi) ανεβαίνει μόνο όταν το δηλώνει το
// index, με ίδια bytes και sha256· το ίδιο για το GLB των δωματίων (index.domatia)· κάθε άλλο GLB απορρίπτεται. Χωρίς σύνδεση.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';

import { EKSTRA_GLB, KLEIDI_ANAFORAS, KLEIDI_DOMATION, KLEIDI_XORON, etoimase } from '../montela_etoimasia.mjs';
import { pigesMontelou } from '../../public/montela_piges.js';

const sha = b => createHash('sha256').update(b).digest('hex');
const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true }); });

/** Φάκελος με όροφο 0 και (προαιρετικά) GLB χώρων. `xoroi` = η εγγραφή του index (null = καμία). */
function fakelos({ xoroi, glbXoron = 'xoroi-glb', alla = {} } = {}) {
  const f = mkdtempSync(join(tmpdir(), 'montela-'));
  fakeloi.push(f);
  writeFileSync(join(f, 'montelo_3d_0.glb'), 'orofos-0');
  if (glbXoron != null) writeFileSync(join(f, 'montelo_3d_xoroi.glb'), glbXoron);
  for (const [a, p] of Object.entries(alla)) writeFileSync(join(f, a), p);
  const ix = { orofoi: [{ id: '0', sha256: sha('orofos-0') }] };
  if (xoroi !== null) {
    ix.xoroi = xoroi ?? { arxeio: 'montelo_3d_xoroi.glb', plithos: 56, bytes: Buffer.byteLength('xoroi-glb'), sha256: sha('xoroi-glb'), orato: false };
  }
  writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify(ix));
  return f;
}

describe('montela_etoimasia: αναφορά των αρθρώσεων (ΑΝΕΒ-ΑΡΘ-01)', () => {
  const A = '{"v":1,"provlimata":[]}';
  test('μόνο με meArthroseis: ανεβαίνει το κείμενο ως έχει, αλλιώς ούτε αν υπάρχει το αρχείο', () => {
    const f = fakelos({ alla: { 'glb_arthroseis.json': A } });
    assert.equal(etoimase(f, { meArthroseis: true }).dedomena[KLEIDI_ANAFORAS], A);
    assert.equal(KLEIDI_ANAFORAS in etoimase(f).dedomena, false);
    assert.throws(() => etoimase(fakelos(), { meArthroseis: true }), /glb_arthroseis\.json/);
  });
  test('πάνω από το όριο της βάσης → σφάλμα· όροφος με το όνομα του κλειδιού → σφάλμα', () => {
    assert.throws(() => etoimase(fakelos({ alla: { 'glb_arthroseis.json': 'x'.repeat(10_000_001) } }), { meArthroseis: true }), /glb_arthroseis\.json/);
    const f = fakelos({ xoroi: null, glbXoron: null, alla: { [`montelo_3d_${KLEIDI_ANAFORAS}.glb`]: 'g' } });
    writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify({ orofoi: [{ id: KLEIDI_ANAFORAS, sha256: sha('g') }] }));
    assert.throws(() => etoimase(f), new RegExp(KLEIDI_ANAFORAS));
  });
});

describe('montela_etoimasia: από ποιο IFC βγήκε κάθε κτίριο (index.pigi)', () => {
  const me = (index, alla) => {
    const f = fakelos({ xoroi: null, glbXoron: null, alla });
    writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify({ orofoi: [{ id: '0', sha256: sha('orofos-0') }], ...index }));
    return f;
  };
  test('ανεβαίνει και χωριστά, ίδιο με του index, και το βρίσκει η σελίδα· χωρίς index.pigi δεν ανεβαίνει', async () => {
    const pigi = { ktiria: [{ ktirio: 'Α', arxeio: 'a.ifc', sha256: 'a'.repeat(64) }] }, { dedomena } = etoimase(me({ pigi }));
    assert.deepEqual(Object.keys(dedomena).sort(), ['0', 'index', 'pigi']);
    assert.deepEqual(JSON.parse(dedomena.pigi), JSON.parse(dedomena.index).pigi);
    const get = async p => { const v = dedomena[p.replace('montela/dokimi/', '')]; return { exists: () => v !== undefined, val: () => v }; };
    assert.deepEqual(await pigesMontelou({ db: null, ref: (_, p) => p, get, ergo: 'dokimi' }).ktiria(), { ktiria: pigi.ktiria, plires: false });
    assert.deepEqual(Object.keys(etoimase(me({})).dedomena).sort(), ['0', 'index']);
  });
  test('όροφος με το όνομα του κλειδιού → σφάλμα', () => {
    assert.throws(() => etoimase(me({ orofoi: [{ id: 'pigi', sha256: sha('g') }] }, { 'montelo_3d_pigi.glb': 'g' })), /μη έγκυρος όροφος «pigi»/);
  });
});

describe('montela_etoimasia: GLB των χώρων (index.xoroi)', () => {
  test('δηλωμένο, ίδια bytes και sha256 → ανεβαίνει στο κλειδί «xoroi»', () => {
    const r = etoimase(fakelos());
    assert.equal(KLEIDI_XORON, 'xoroi');
    assert.equal(r.xoroi.arxeio, 'montelo_3d_xoroi.glb');
    assert.equal(r.xoroi.sha, sha('xoroi-glb'));
    assert.deepEqual(JSON.parse(r.dedomena.xoroi), { sha: sha('xoroi-glb'), b64: Buffer.from('xoroi-glb').toString('base64') });
    assert.deepEqual(Object.keys(r.dedomena).sort(), ['0', 'index', 'xoroi']);
  });

  test('sha256 που δεν ταιριάζει με το index → σφάλμα, τίποτα δεν ανεβαίνει', () => {
    assert.throws(() => etoimase(fakelos({ glbXoron: 'allo-glb!' })),
      /montelo_3d_xoroi\.glb: το sha256 του .* δεν είναι αυτό του montelo_3d_index\.json/);
  });

  test('bytes που δεν ταιριάζουν με το index → σφάλμα', () => {
    assert.throws(() => etoimase(fakelos({ glbXoron: 'xoroi-glb-megalytero' })), /montelo_3d_xoroi\.glb: 20 bytes, το montelo_3d_index\.json λέει 9/);
  });

  test('δηλωμένο χωρίς sha256 → σφάλμα', () => {
    assert.throws(() => etoimase(fakelos({ xoroi: { arxeio: 'montelo_3d_xoroi.glb' } })), /λείπει το xoroi\.sha256/);
  });

  test('δηλωμένο αλλά λείπει από τον φάκελο → ανεβαίνουν τα υπόλοιπα, με σημείωση (όπως ως τώρα, P10)', () => {
    const r = etoimase(fakelos({ glbXoron: null }));
    assert.deepEqual(r.xoroi, { arxeio: 'montelo_3d_xoroi.glb', leipei: true });
    assert.deepEqual(Object.keys(r.dedomena).sort(), ['0', 'index']);
  });

  test('GLB χώρων χωρίς εγγραφή στο index → απορρίπτεται, όπως πριν', () => {
    assert.throws(() => etoimase(fakelos({ xoroi: null })),
      /αρχεία που δεν είναι στο montelo_3d_index\.json: montelo_3d_xoroi\.glb/);
  });

  test('άλλο άγνωστο GLB δίπλα στο δηλωμένο → απορρίπτεται', () => {
    assert.throws(() => etoimase(fakelos({ alla: { 'montelo_3d_agnosto.glb': 'x' } })),
      /αρχεία που δεν είναι στο montelo_3d_index\.json: montelo_3d_agnosto\.glb/);
  });

  test('xoroi.arxeio εκτός μορφής ή ίδιο με όροφο → σφάλμα', () => {
    for (const arxeio of ['../montelo_3d_xoroi.glb', 'xoroi.glb', 'montelo_3d_0.glb', '']) {
      assert.throws(() => etoimase(fakelos({ xoroi: { arxeio, sha256: sha('xoroi-glb') } })), /μη έγκυρο xoroi\.arxeio/, arxeio);
    }
  });

  test('όροφος με id «xoroi» → σφάλμα (το κλειδί ανήκει στους χώρους)', () => {
    const f = fakelos({ xoroi: null, glbXoron: null });
    writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify({ orofoi: [{ id: 'xoroi', sha256: sha('orofos-0') }] }));
    assert.throws(() => etoimase(f), /μη έγκυρος όροφος «xoroi»/);
  });
});

// ΑΝΕΒ-ΔΩΜ-01: το GLB των δωματίων (index.domatia) με τους ίδιους ελέγχους με τους χώρους.
/** Φάκελος με όροφο 0, GLB χώρων και GLB δωματίων. `domatia` = η εγγραφή του index (null = καμία). */
function fakelosDomation({ domatia, glbDomation = 'domatia-glb', alla = {} } = {}) {
  const f = fakelos({ alla });
  if (glbDomation != null) writeFileSync(join(f, 'montelo_3d_domatia.glb'), glbDomation);
  const ix = { orofoi: [{ id: '0', sha256: sha('orofos-0') }],
    xoroi: { arxeio: 'montelo_3d_xoroi.glb', bytes: Buffer.byteLength('xoroi-glb'), sha256: sha('xoroi-glb') } };
  if (domatia !== null) {
    ix.domatia = domatia ?? { arxeio: 'montelo_3d_domatia.glb', js: 'montelo_3d_domatia.js', plithos: 136, orato: false,
      bytes: Buffer.byteLength('domatia-glb'), sha256: sha('domatia-glb'), stroma: 'Δωμάτια' };
  }
  writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify(ix));
  return f;
}

describe('montela_etoimasia: GLB των δωματίων (index.domatia)', () => {
  test('δηλωμένο, ίδια bytes και sha256 → ανεβαίνει στο κλειδί «domatia», δίπλα στους χώρους', () => {
    const r = etoimase(fakelosDomation());
    assert.equal(KLEIDI_DOMATION, 'domatia');
    assert.deepEqual(EKSTRA_GLB, ['xoroi', 'domatia']);
    assert.equal(r.domatia.arxeio, 'montelo_3d_domatia.glb');
    assert.equal(r.domatia.sha, sha('domatia-glb'));
    assert.deepEqual(JSON.parse(r.dedomena.domatia), { sha: sha('domatia-glb'), b64: Buffer.from('domatia-glb').toString('base64') });
    assert.deepEqual(Object.keys(r.dedomena).sort(), ['0', 'domatia', 'index', 'xoroi']);
    assert.equal(r.ekstra.domatia, r.domatia);
  });

  test('sha256 που δεν ταιριάζει → σφάλμα', () => {
    assert.throws(() => etoimase(fakelosDomation({ glbDomation: 'allo-glb-xx' })),
      /montelo_3d_domatia\.glb: το sha256 του .* δεν είναι αυτό του montelo_3d_index\.json/);
  });

  test('bytes που δεν ταιριάζουν → σφάλμα', () => {
    assert.throws(() => etoimase(fakelosDomation({ glbDomation: 'domatia-glb-megalytero' })),
      /montelo_3d_domatia\.glb: 22 bytes, το montelo_3d_index\.json λέει 11/);
  });

  test('χωρίς sha256 → σφάλμα', () => {
    assert.throws(() => etoimase(fakelosDomation({ domatia: { arxeio: 'montelo_3d_domatia.glb' } })), /λείπει το domatia\.sha256/);
  });

  test('δηλωμένο αλλά λείπει από τον φάκελο → ανεβαίνουν τα υπόλοιπα, με σημείωση', () => {
    const r = etoimase(fakelosDomation({ glbDomation: null }));
    assert.deepEqual(r.domatia, { arxeio: 'montelo_3d_domatia.glb', leipei: true });
    assert.deepEqual(Object.keys(r.dedomena).sort(), ['0', 'index', 'xoroi']);
  });

  test('GLB δωματίων χωρίς εγγραφή στο index → απορρίπτεται (το σφάλμα του 23/12)', () => {
    assert.throws(() => etoimase(fakelosDomation({ domatia: null })),
      /αρχεία που δεν είναι στο montelo_3d_index\.json: montelo_3d_domatia\.glb/);
  });

  test('χωρίς domatia στο index και χωρίς αρχείο → όπως πριν, κανένα κλειδί domatia', () => {
    const r = etoimase(fakelosDomation({ domatia: null, glbDomation: null }));
    assert.equal(r.domatia, null);
    assert.deepEqual(Object.keys(r.dedomena).sort(), ['0', 'index', 'xoroi']);
  });

  test('domatia.arxeio εκτός μορφής, ίδιο με όροφο ή με το αρχείο των χώρων → σφάλμα', () => {
    for (const arxeio of ['../montelo_3d_domatia.glb', 'domatia.glb', 'montelo_3d_0.glb', 'montelo_3d_xoroi.glb', '']) {
      assert.throws(() => etoimase(fakelosDomation({ domatia: { arxeio, sha256: sha('domatia-glb') } })), /μη έγκυρο domatia\.arxeio/, arxeio);
    }
  });

  test('όροφος με id «domatia» → σφάλμα (το κλειδί ανήκει στα δωμάτια)', () => {
    const f = fakelos({ xoroi: null, glbXoron: null });
    writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify({ orofoi: [{ id: 'domatia', sha256: sha('orofos-0') }] }));
    assert.throws(() => etoimase(f), /μη έγκυρος όροφος «domatia»/);
  });
});
