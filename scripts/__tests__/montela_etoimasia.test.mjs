// Δοκιμές του montela_etoimasia.mjs (3D-ΜΕΣΑ-01): το GLB των χώρων (index.xoroi) ανεβαίνει μόνο όταν το δηλώνει το
// index, με ίδια bytes και sha256· το ίδιο για το GLB των δωματίων (index.domatia)· κάθε άλλο GLB απορρίπτεται. Χωρίς σύνδεση.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';

import { EKSTRA_GLB, KLEIDI_ANAFORAS, KLEIDI_DOMATION, KLEIDI_XORON, SIMA_XORIS_MELETI, etoimase, etoimaseFosAera } from '../montela_etoimasia.mjs';
import { grapseGlb } from './glb_pseytiko.mjs';
import { SHA_X, aerismos, fotismos } from './fos_aeras_pseytika.mjs';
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

describe('montela_etoimasia: πακέτο που αντικαθιστά στοιχεία του κτιρίου (synoda.antikathista)', () => {
  const G = { 0: ['a', ['b', 'c'], null], 1: ['d'], pak: ['p'], allo: ['q'] };
  const me = (antikathista, alla = {}) => {
    const glb = Object.fromEntries(Object.entries(G).map(([id, l]) => [id, grapseGlb({ meshes: [{ extras: { features: l.map(gid => (gid ? { gid } : {})) } }] }, Buffer.alloc(4))]));
    const f = fakelos({ xoroi: null, glbXoron: null, alla: Object.fromEntries(Object.entries(glb).map(([id, b]) => [`montelo_3d_${id}.glb`, b])) });
    writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify({
      orofoi: Object.keys(G).map(id => ({ id, sha256: sha(glb[id]) })),
      synoda: [{ paketo: 'pak', me: ['0'], epipeda: ['Χ'], ...(antikathista === undefined ? {} : { antikathista }), ...alla }, { paketo: 'allo', me: ['0'], epipeda: ['Ψ'] }],
    }));
    return f;
  };
  test('όλα τα GlobalId στο κτίριο: ανεβαίνει με το πεδίο ως έχει· χωρίς το πεδίο κανένας έλεγχος', () => {
    assert.deepEqual(JSON.parse(etoimase(me(['a', 'c', 'b', 'd'])).dedomena.index).synoda[0].antikathista, ['a', 'c', 'b', 'd']);
    assert.ok(etoimase(me(undefined)).dedomena.index);
  });
  test('GlobalId που λείπει, ή υπάρχει μόνο σε πακέτο → σφάλμα που λέει ποιο', () => {
    assert.throws(() => etoimase(me(['a', 'leipei'])), /«pak» έχει GlobalId που δεν υπάρχουν στο κτίριο: leipei$/);
    assert.throws(() => etoimase(me(['q'])), /δεν υπάρχουν στο κτίριο: q$/);
    assert.throws(() => etoimase(me(['1', '2', '3', '4', '5', '6', '7'])), /1, 2, 3, 4, 5 \(και 2 ακόμη\)$/);
  });
  test('ενωμένο στοιχείο κατά το ήμισυ, κενό «me», άγνωστο πακέτο, όχι λίστα → σφάλμα', () => {
    assert.throws(() => etoimase(me(['a', 'b'])), /ενωμένου στοιχείου.*: b$/);
    assert.throws(() => etoimase(me(['a'], { me: [] })), /κανέναν όροφο/);
    assert.throws(() => etoimase(me(['a'], { paketo: 'agnosto' })), /δεν υπάρχει στη λίστα orofoi/);
    for (const x of ['a', [], [7], {}]) assert.throws(() => etoimase(me(x)), /πρέπει να είναι λίστα GlobalId/);
  });
});

describe('montela_etoimasia: μελέτες φωτισμού και αερισμού (ΦΩΣ-ΑΕΡΑΣ-01)', () => {
  const me = (f, a) => fakelos({ alla: { ...(f ? { 'fotismos.json': JSON.stringify(f) } : {}), ...(a ? { 'aerismos.json': JSON.stringify(a) } : {}) } });
  test('χωρίς μελέτες: τίποτα δεν αλλάζει, το index μένει ίδιο byte προς byte', () => {
    const f = fakelos();
    assert.deepEqual(etoimaseFosAera(f), { fosAera: null, minymata: [] });
    assert.deepEqual(Object.keys(etoimase(f).dedomena).sort(), ['0', 'index', 'xoroi']);
    assert.equal(etoimase(f).dedomena.index, readFileSync(join(f, 'montelo_3d_index.json'), 'utf8'));
  });
  test('ενωμένες ανεβαίνουν στο κλειδί «fos_aeras», και το index λέει ότι υπάρχουν, με το αποτύπωμά τους', () => {
    const f = me(fotismos(), aerismos()), { fosAera, minymata } = etoimaseFosAera(f), r = etoimase(f, { fosAera });
    assert.deepEqual(minymata, []);
    const t = JSON.parse(r.dedomena.fos_aeras), ix = JSON.parse(r.dedomena.index);
    assert.equal(t.sha, sha(t.json));
    assert.deepEqual(ix.fos_aeras, { sha256: t.sha, meletes: { fotismos: '2026-01-31', aerismos: '2026-01-31' }, xoroi: 4 });
    assert.equal(ix.orofoi[0].sha256, sha('orofos-0'), 'το υπόλοιπο index μένει');
    assert.equal(r.ekdosiFosAera.katastasi, 'agnosti', 'το index του τεστ δεν δηλώνει κτίρια');
    const mia = etoimaseFosAera(me(null, aerismos()));
    assert.deepEqual([mia.fosAera.meletes, mia.minymata], [{ aerismos: '2026-01-31' }, ['⚠ λείπει η μελέτη φωτισμού (fotismos.json)']], 'και μία μόνη της, με μήνυμα για την άλλη');
  });
  test('προειδοποίηση όταν το 3D βγήκε από άλλο IFC', () => {
    const f = me(fotismos(), aerismos()), ix = JSON.parse(readFileSync(join(f, 'montelo_3d_index.json'), 'utf8'));
    writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify({ ...ix, pigi: { ktiria: [{ ktirio: 'Χ', sha256: SHA_X }, { ktirio: 'Ψ', sha256: SHA_X }] } }));
    assert.match(etoimase(f, { fosAera: etoimaseFosAera(f).fosAera }).ekdosiFosAera.minima, /άλλη έκδοση του μοντέλου \(κτίριο Ψ\)/);
  });
  test('λάθος μελέτη μένει έξω με μία γραμμή που λέει ποιο αρχείο και γιατί· η άλλη και το μοντέλο ανεβαίνουν', () => {
    const f = fotismos();
    Object.values(f.xoroi)[0].elegxoi[0].katastasi = 'entaxei';
    const fa = me(f, aerismos()), r = etoimaseFosAera(fa);
    assert.deepEqual([Object.keys(r.fosAera.meletes), r.minymata.length], [['aerismos'], 1]);
    assert.match(r.minymata[0], /^⚠ ΠΡΟΕΙΔΟΠΟΙΗΣΗ φωτισμός και αερισμός: fotismos\.json: .*δεν τηρεί το όριο/);
    assert.ok(r.minymata[0].includes(`${SIMA_XORIS_MELETI} φωτισμού`) && !r.minymata[0].includes('\n'), r.minymata[0]);
    assert.deepEqual(Object.keys(etoimase(fa, { fosAera: r.fosAera }).dedomena).sort(), ['0', 'fos_aeras', 'index', 'xoroi']);
  });
  test('χαλασμένο JSON, null, false, 0, "" → ποτέ σιωπηλά, ποτέ στάση· χωρίς καμία σωστή το index μένει ίδιο', () => {
    for (const keimeno of ['{', 'null', 'false', '0', '""', '[]', '']) {
      const fa = fakelos({ alla: { 'fotismos.json': keimeno } }), r = etoimaseFosAera(fa);
      assert.equal(r.fosAera, null, keimeno);
      assert.match(r.minymata[0], /ΠΡΟΕΙΔΟΠΟΙΗΣΗ .*fotismos\.json: ./, keimeno); assert.deepEqual(r.minymata.slice(1), ['⚠ λείπει η μελέτη αερισμού (aerismos.json)']);
      assert.equal(etoimase(fa, { fosAera: r.fosAera }).dedomena.index, readFileSync(join(fa, 'montelo_3d_index.json'), 'utf8'));
    }
  });
  test('meleti με όνομα του Object.prototype: σφάλμα στη λίστα, όχι στάση· η άλλη μελέτη και το μοντέλο ανεβαίνουν', () => {
    for (const meleti of ['constructor', '__proto__', 'toString']) {
      const fa = me({ ...fotismos(), meleti }, aerismos()), r = etoimaseFosAera(fa);
      assert.deepEqual(Object.keys(r.fosAera.meletes), ['aerismos'], meleti);
      assert.ok(r.minymata[0].includes(`fotismos.json: meleti «${meleti}» αντί για fotismos ή aerismos`), r.minymata[0]);
      assert.deepEqual(Object.keys(etoimase(fa, { fosAera: r.fosAera }).dedomena).sort(), ['0', 'fos_aeras', 'index', 'xoroi']);
    }
  });
  test('σφάλμα που έρχεται σε πολλές γραμμές γράφεται σε μία, με αρχείο, αιτία και σήμα', () => {
    const r = etoimaseFosAera(fakelos({ alla: { 'fotismos.json': '{\n\t"v": lathos,\r\n   "x": 1\n}' } }));
    assert.doesNotMatch(r.minymata[0], /[\n\r\t]| {2}/);
    assert.match(r.minymata[0], /fotismos\.json: μη έγκυρο JSON \(.*"v": lathos.*ΧΩΡΙΣ μελέτη χώρων φωτισμού/);
  });
  test('μελέτη από παλιό IFC μένει έξω, η σωστή ανεβαίνει· χώρος που διαφέρει γράφεται με το όνομά του', () => {
    const palia = aerismos(); palia.pigi.ktiria[1].sha256 = SHA_X;
    const f = me(fotismos(), palia), ix = JSON.parse(readFileSync(join(f, 'montelo_3d_index.json'), 'utf8'));
    writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify({ ...ix, pigi: { ktiria: fotismos().pigi.ktiria } }));
    const r = etoimaseFosAera(f);
    assert.deepEqual(Object.keys(r.fosAera.meletes), ['fotismos']); assert.match(r.minymata[0], /aerismos\.json: .*άλλα αρχεία IFC/);
    const a = aerismos(); Object.values(a.xoroi)[1].onoma = 'Άλλο';
    const d = etoimaseFosAera(me(fotismos(), a));
    assert.deepEqual([Object.keys(d.fosAera.meletes), d.minymata.length], [['fotismos', 'aerismos'], 1]); assert.match(d.minymata[0], /«Λουτρό»: διαφέρει το onoma/);
  });
  test('όροφος με το όνομα του κλειδιού → σφάλμα', () => {
    const o = fakelos({ xoroi: null, glbXoron: null, alla: { 'montelo_3d_fos_aeras.glb': 'g' } });
    writeFileSync(join(o, 'montelo_3d_index.json'), JSON.stringify({ orofoi: [{ id: 'fos_aeras', sha256: sha('g') }] }));
    assert.throws(() => etoimase(o), /μη έγκυρος όροφος «fos_aeras»/);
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

describe('montela_etoimasia: αναλυτικά κουφώματα ανά όροφο (3D-ΚΟΥΦ-02)', () => {
  const K = 'montelo_3d_0_konta.glb';
  const me = (konta, alla = { [K]: 'konta-glb' }, id = '0') => {
    const f = fakelos({ xoroi: null, glbXoron: null, alla: { ...alla, [`montelo_3d_${id}.glb`]: 'orofos-0' } });
    if (id !== '0') rmSync(join(f, 'montelo_3d_0.glb'));
    writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify({ orofoi: [{ id, sha256: sha('orofos-0'), ...(konta && { koufomata_konta: konta }) }] }));
    return f;
  };
  const SOSTO = { arxeio: K, sha256: sha('konta-glb'), bytes: 9 };

  test('ανεβαίνει στο «konta_<όροφος>» ίδιο byte προς byte, και η σελίδα το βρίσκει με την ίδια πηγή των ορόφων', async () => {
    const { dedomena, konta } = etoimase(me(SOSTO));
    assert.deepEqual(Object.keys(dedomena).sort(), ['0', 'index', 'konta_0']);
    assert.equal(konta[0].arxeio, K);
    const x = JSON.parse(dedomena.konta_0);
    assert.deepEqual([x.sha, Buffer.from(x.b64, 'base64').toString()], [sha('konta-glb'), 'konta-glb']);
    const get = async p => { const v = dedomena[p.replace('montela/dokimi/', '')]; return { exists: () => v !== undefined, val: () => v }; };
    assert.ok(await pigesMontelou({ db: null, ref: (_, p) => p, get, ergo: 'dokimi' }).pigi('konta_0'));
  });
  test('χωρίς δήλωση στο ευρετήριο: κανένα κλειδί· αρχείο χωρίς δήλωση: απορρίπτεται', () => {
    assert.deepEqual(Object.keys(etoimase(me(null, {})).dedomena).sort(), ['0', 'index']);
    assert.throws(() => etoimase(me(null)), /αρχεία που δεν είναι στο montelo_3d_index\.json: montelo_3d_0_konta\.glb/);
  });
  test('δηλωμένο αλλά λείπει, άλλα bytes, άλλο sha256, αρχείο ορόφου ή κρατημένο όνομα: σφάλμα, δεν ανεβαίνει μισό', () => {
    assert.throws(() => etoimase(me(SOSTO, {})), /λείπει το montelo_3d_0_konta\.glb/);
    assert.throws(() => etoimase(me({ ...SOSTO, bytes: 8 })), /9 bytes/);
    assert.throws(() => etoimase(me({ ...SOSTO, sha256: sha('άλλο') })), /sha256/);
    assert.throws(() => etoimase(me({ ...SOSTO, arxeio: 'montelo_3d_0.glb' })), /μη έγκυρο koufomata_konta/);
    assert.throws(() => etoimase(me(null, {}, 'konta_0')), /μη έγκυρος όροφος «konta_0»/);
  });
});
