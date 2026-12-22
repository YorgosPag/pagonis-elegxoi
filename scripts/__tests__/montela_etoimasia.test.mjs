// Δοκιμές του montela_etoimasia.mjs (3D-ΜΕΣΑ-01, #44): το GLB των χώρων (index.xoroi) ανεβαίνει μόνο όταν το δηλώνει το
// index, με ίδια bytes και sha256· κάθε άλλο GLB απορρίπτεται όπως πριν. Χωρίς σύνδεση.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';

import { KLEIDI_XORON, etoimase } from '../montela_etoimasia.mjs';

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
