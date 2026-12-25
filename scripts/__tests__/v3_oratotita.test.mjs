// 3D-ΠΡΟΒ 1: ορατότητα ανά κόμβο του δέντρου (oratotita.js) και έξοδος σε μορφή BCF, χωρίς browser.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { KatastasiStoixeion, KANALI, stoixeiaPlegmatos, psevdonymoFid } = await import('../../public/v3/ylika.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const { ORIO_BCF, oratotitaBcf, tritiKatastasi } = await import('../../public/v3/logiki.js');
const THREE = await import('three');

const FEATS = f => [{ ly: 'ΦΕΡΩΝ', gid: `k${f}` }, { ly: 'ΦΕΡΩΝ', gid: `t${f}` }, { ly: 'ΤΖΑΜΙΑ', gid: `z${f}` }, { gid: `x${f}` }];

/** Τρεις όροφοι· φορτωμένοι μόνο όσοι ζητηθούν με fortose(), όπως στον πυρήνα (πλέγμα ανά επίπεδο). */
function neo({ leitourgia = 'all', orofos = '1' } = {}) {
  const SEIRA = ['0', '1', '2'], gegonota = [];
  const ctx = {
    SEIRA, FL: new Map(), orofos, leitourgia, anaFortosi: [], kare: 0, zitaSxediasi() { ctx.kare++; }, ev: { emit: (t, d) => gegonota.push([t, d]) },
    oratoi: () => (ctx.leitourgia === 'all' ? SEIRA : ctx.leitourgia === 'one' ? [ctx.orofos] : SEIRA.slice(0, SEIRA.indexOf(ctx.orofos) + 1)),
  };
  const o = oratotita(ctx); ctx.oratotita = o;
  const fortose = (id, feats = FEATS(id)) => {
    const mesh = (ids, elafry = false) => ({ visible: true, userData: { ids, elafry } });
    const r = { id, feats, kat: new KatastasiStoixeion(feats.length), meshes: [mesh([0, 1]), mesh([2], true), mesh([3])] };
    ctx.FL.set(id, r); ctx.anaFortosi.forEach(f => f(r));
    return r;
  };
  const kryfa = id => ctx.FL.get(id).feats.map((_, i) => (ctx.FL.get(id).kat.get(i, KANALI.kryfo) ? 1 : 0)).join('');
  return { ctx, o, api: o.api, fortose, kryfa, gegonota };
}
const gids = k => k.visibility.exceptions.map(e => e.ifc_guid).sort();

test('τρεις καταστάσεις γονέα: όλα ορατά / κανένα / μερικά / χωρίς παιδιά', () => {
  assert.deepEqual([tritiKatastasi(0, 5), tritiKatastasi(5, 5), tritiKatastasi(2, 5), tritiKatastasi(0, 0)], ['true', 'false', 'mixed', null]);
});

test('ο γονέας περνά στα παιδιά, τα παιδιά δίνουν την κατάσταση του γονέα, οι άλλοι όροφοι δεν αλλάζουν', () => {
  const { api, fortose, kryfa, gegonota } = neo();
  fortose('0'); fortose('1');
  api.vale({ orofos: '1' }, false);
  assert.deepEqual([kryfa('0'), kryfa('1')], ['0000', '1111']);
  assert.deepEqual([api.komvos({ orofos: '1' }), api.komvos({ orofos: '1', ly: 'ΦΕΡΩΝ' }), api.komvos({ orofos: '0' })], ['false', 'false', 'true']);
  assert.equal(api.komvos({ ly: 'ΦΕΡΩΝ' }), 'mixed', 'κουμπί «Επίπεδα 3D»: κρυφό στον έναν όροφο');
  api.vale({ orofos: '1', id: 1 }, true);
  assert.deepEqual([kryfa('1'), api.komvos({ orofos: '1', id: 1 }), api.komvos({ orofos: '1', ly: 'ΦΕΡΩΝ' }), api.komvos({ orofos: '1' })], ['1011', 'true', 'mixed', 'mixed']);
  assert.equal(api.komvos({ orofos: '1', ly: '—' }), 'false', 'στοιχείο χωρίς επίπεδο = κόμβος «—»');
  api.vale({ orofos: '1' }, true);
  assert.deepEqual([kryfa('1'), api.komvos({ orofos: '1' })], ['0000', 'true']);
  assert.equal(api.komvos({ orofos: '9' }), null);
  assert.deepEqual(gegonota.map(([t, d]) => [t, d.kryfa]), [['oratotita', 4], ['oratotita', 3], ['oratotita', 0]]);
});

test('επίπεδο σε όλους τους ορόφους: και σε όροφο που φορτώνει μετά· «Δείξε όλα» το σβήνει', () => {
  const { api, fortose, kryfa } = neo();
  fortose('0');
  api.vale({ ly: 'ΦΕΡΩΝ' }, false);
  fortose('1');
  assert.deepEqual([kryfa('0'), kryfa('1'), api.komvos({ ly: 'ΦΕΡΩΝ' }), api.komvos({ ly: 'ΣΤΕΓΗ' })], ['1100', '1100', 'false', 'true']);
  api.vale({ ly: 'ΣΤΕΓΗ' }, false);
  assert.equal(api.komvos({ ly: 'ΣΤΕΓΗ' }), 'false', 'επίπεδο που δεν φορτώθηκε ακόμη: ο κανόνας');
  api.vale({}, true);
  fortose('2');
  assert.deepEqual([kryfa('0'), kryfa('1'), kryfa('2'), api.komvos({ ly: 'ΣΤΕΓΗ' })], ['0000', '0000', '0000', 'true']);
});

test('«Μόνο αυτό»: κρυφός και όροφος που φορτώνει μετά· κουτάκι στο δέντρο → δεν είναι πια «μόνο»', () => {
  const { o, api, fortose, kryfa } = neo();
  fortose('0'); fortose('1');
  o.monoAuto({ orofos: '1', id: 2 });
  fortose('2');
  assert.deepEqual([kryfa('0'), kryfa('1'), kryfa('2')], ['1111', '1101', '1111']);
  assert.deepEqual(api.katastasi().mono, { orofos: '1', id: 2 });
  assert.deepEqual(api.katastasi().visibility, { default_visibility: false, exceptions: [{ ifc_guid: 'z1' }] });
  api.vale({ orofos: '0', id: 0 }, true);
  assert.equal(api.katastasi().mono, null);
});

test('3D-ΔΕΝΤΡΟ-01: «Μόνο αυτό» σε κόμβο του δέντρου (όροφος · επίπεδο ορόφου) μέσα από το api', () => {
  const { api, fortose, kryfa } = neo();
  fortose('0'); fortose('1');
  api.monoAuto({ orofos: '1' });
  fortose('2');
  assert.deepEqual([kryfa('0'), kryfa('1'), kryfa('2')], ['1111', '0000', '1111']);
  assert.deepEqual([api.komvos({ orofos: '1' }), api.komvos({ orofos: '0' })], ['true', 'false']);
  api.monoAuto({ orofos: '0', ly: 'ΦΕΡΩΝ' });
  assert.deepEqual([kryfa('0'), kryfa('1'), kryfa('2')], ['0011', '1111', '1111']);
  api.vale({}, true);
  assert.deepEqual([kryfa('0'), kryfa('1'), kryfa('2')], ['0000', '0000', '0000']);
});

test('3D-ΔΕΝΤΡΟ-01: όψη απομόνωσης = απομόνωση (X-ray) και ισχύει και για όροφό της που φορτώνει μετά, ως το «Δείξε όλα»', () => {
  const { o, api, fortose, kryfa } = neo();
  fortose('0'); fortose('1');
  api.orise({ default_visibility: false, exceptions: [{ ifc_guid: 'z1' }, { ifc_guid: 'k2' }] });
  assert.equal(o.apomonosi, true, 'όπως το «Μόνο αυτό»: τα κρυφά φαντάσματα στο X-ray');
  fortose('2');
  assert.deepEqual([kryfa('0'), kryfa('1'), kryfa('2')], ['1111', '1101', '0111'], 'ο 2ος: μόνο η εξαίρεση k2, όχι όλος ορατός');
  // όψη με προεπιλογή «ορατό»: όχι απομόνωση· οι εξαιρέσεις κρύβονται και σε όροφο που φορτώνει μετά
  const b = neo();
  b.fortose('0'); b.fortose('1');
  b.api.orise({ default_visibility: true, exceptions: [{ ifc_guid: 't2' }] });
  assert.equal(b.o.apomonosi, false);
  b.fortose('2');
  assert.equal(b.kryfa('2'), '0100');
  // «Δείξε όλα» σβήνει τον κανόνα της όψης· και το «Μόνο αυτό» τον αντικαθιστά
  const c = neo({ leitourgia: 'upto', orofos: '1' });
  c.fortose('0');
  c.api.orise({ default_visibility: false, exceptions: [] });
  c.api.vale({}, true);
  assert.equal(c.o.apomonosi, false);
  c.fortose('1');
  assert.equal(c.kryfa('1'), '0000');
  c.api.orise({ default_visibility: false, exceptions: [] });
  c.api.monoAuto({ orofos: '1', id: 0 });
  c.fortose('2');
  assert.deepEqual([c.kryfa('1'), c.kryfa('2')], ['0111', '1111']);
});

test('όψη με «Μόνο» και μετά «Όλο»: ίδιο αποτέλεσμα όποτε κι αν φορτώσουν οι όροφοι που δεν έδειχνε η λειτουργία', () => {
  const OPSEIS = {
    'προεπιλογή «κρυφό»': [{ default_visibility: false, exceptions: [{ ifc_guid: 'k1' }, { ifc_guid: 't1' }] }, '0011'],
    'προεπιλογή «ορατό»': [{ default_visibility: true, exceptions: ['z1', 'k0', 't0', 'z0', 'k2'].map(ifc_guid => ({ ifc_guid })) }, '0010'],
  };
  for (const [onoma, [opsi, trexon]] of Object.entries(OPSEIS)) for (const prin of [['0', '1', '2'], ['1'], ['0', '1'], ['1', '2']]) {
    const { ctx, api, fortose, kryfa } = neo({ leitourgia: 'one', orofos: '1' });
    prin.forEach(id => fortose(id));
    api.orise(opsi);
    ctx.leitourgia = 'all';
    for (const id of ctx.SEIRA) if (!ctx.FL.has(id)) fortose(id);
    // ό,τι έκρυβε μόνο η λειτουργία «Μόνο» φαίνεται με το «Όλο»· ο όροφος της όψης κρατά ό,τι έκρυψε η όψη
    assert.deepEqual(ctx.SEIRA.map(kryfa), ['0000', trexon, '0000'], `${onoma}, πριν από την όψη: ${prin}`);
  }
});

test('πλέγμα χωρίς ορατό στοιχείο δεν σχεδιάζεται· με ένα ορατό σχεδιάζεται· η ελαφριά λειτουργία μένει ξεχωριστή', () => {
  const { ctx, o, api, fortose } = neo();
  const r = fortose('0'), orata = () => r.meshes.map(m => m.visible);
  api.vale({ orofos: '0', id: 0 }, false);
  assert.deepEqual(orata(), [true, true, true]);
  api.vale({ orofos: '0', id: 1 }, false);
  assert.deepEqual(orata(), [false, true, true]);
  ctx.elafry = true; o.efarmogi();
  assert.deepEqual(orata(), [false, false, true]);
  assert.deepEqual(gids(api.katastasi()), ['x0', 'z0'], 'το z0 φαίνεται: η ελαφριά λειτουργία δεν γράφεται στην όψη');
  ctx.elafry = false; o.efarmogi();
  assert.deepEqual(orata(), [false, true, true]);
  assert.equal(ctx.kare, 2, 'ένα καρέ ανά αλλαγή');
});

test('τα στοιχεία ενός πλέγματος από το _FEATURE_ID_0, μοναδικά', () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(15), 3));
  g.setAttribute('_feature_id_0', new THREE.Float32BufferAttribute([7, 7, 3, 3, 7], 1));
  psevdonymoFid(g);
  assert.deepEqual(stoixeiaPlegmatos(g), [7, 3]);
});

test('BCF Visibility: η μικρότερη λίστα, ακριβής και για τους ορόφους που δεν φαίνονται', () => {
  const { ctx, api, fortose } = neo();
  ['0', '1', '2'].forEach(f => fortose(f));
  assert.deepEqual(api.katastasi(), { visibility: { default_visibility: true, exceptions: [] }, xoris_gid: 0, pano_apo_orio: false, afortotoi: [], kryfa: 0, mono: null });
  api.vale({ orofos: '0', ly: 'ΤΖΑΜΙΑ' }, false);
  assert.deepEqual(api.katastasi().visibility, { default_visibility: true, exceptions: [{ ifc_guid: 'z0' }] });
  ctx.leitourgia = 'upto';   // ως τον 1ο: ο 2ος δεν φαίνεται, άρα είναι κι αυτός στις εξαιρέσεις
  assert.deepEqual(gids(api.katastasi()), ['k2', 't2', 'x2', 'z0', 'z2']);
  ctx.leitourgia = 'one';
  assert.equal(api.katastasi().visibility.default_visibility, false);
  assert.deepEqual(gids(api.katastasi()), ['k1', 't1', 'x1', 'z1']);
});

test('BCF Visibility: όροφος που δεν φορτώθηκε → προεπιλογή «κρυφό», ποτέ σιωπηλά «ορατό»', () => {
  const { api, fortose } = neo({ leitourgia: 'upto' });
  fortose('0'); fortose('1');
  const k = api.katastasi();
  assert.deepEqual(k.afortotoi, ['2']);
  assert.equal(k.visibility.default_visibility, false);
  assert.equal(k.visibility.exceptions.length, 8);
});

test('oratotitaBcf: στοιχεία χωρίς GlobalId μετριούνται, κοινό GlobalId φαίνεται αν φαίνεται έστω ένα κομμάτι, όριο 1000', () => {
  const r = oratotitaBcf([{ gid: 'a', orato: true }, { gid: 'b', orato: true }, { gid: 'a', orato: false }, { orato: false }, { orato: true }]);
  assert.deepEqual(r, { visibility: { default_visibility: true, exceptions: [] }, xoris_gid: 1, pano_apo_orio: false });
  const n = k => oratotitaBcf(Array.from({ length: k }, (_, i) => ({ gid: `g${i}`, orato: true })), false).pano_apo_orio;
  assert.deepEqual([n(ORIO_BCF), n(ORIO_BCF + 1)], [false, true]);
});
