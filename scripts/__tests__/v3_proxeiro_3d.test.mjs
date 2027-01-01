// Πρόχειρο 3D στη σελίδα (ADR-0044): ευρετήριο, τι κρύβεται, χρώματα, πριν / μετά, αποτυχία. Φτιαχτά δεδομένα, χωρίς browser.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import './v3_three.mjs';

const THREE = await import('three');
const { KatastasiStoixeion, KANALI, meKatastasi } = await import('../../public/v3/ylika.js');
const { oratotita } = await import('../../public/v3/oratotita.js');
const { antikatastasi } = await import('../../public/v3/antikatastasi.js');
const { oratoiTora } = await import('../../public/v3/oratoi_orofoi.js');
const { egkyraSynoda } = await import('../../public/v3/synodeutika.js');
const { kartaPaketou } = await import('../../public/v3/idiotites_paketou.js');
const { ARXIKA_XROMATA_ALLAGON, perigrafiAllagis, proxeiro3d } = await import('../../public/v3/proxeiro_3d.js');
const { proxeiroTainia } = await import('../../public/v3/proxeiro_tainia.js');
const { xromataPaketou } = await import('../../public/v3/proxeiro_opsi.js');
const { simeiaPaketou } = await import('../../public/v3/simeia_paketou.js');
const { perigrammaSimeiou } = await import('../../public/v3/proxeiro_simeia.js');
const { XROMATA_ALLAGON } = await import('../../public/v3/xromata_allagon.js');
const { XROMATA_SIMEIOU } = await import('../../public/v3/xromata_simeiou.js');
const { xromataOpseon } = await import('../../public/v3/xromata_opseon.js');
const { meProxeiro } = await import('../../public/proxeiro_piges.js');

const sha = t => createHash('sha256').update(t).digest('hex'), A = 'a'.repeat(64), B = 'b'.repeat(64);
const INDEX = () => ({ pigi: { ktiria: [{ ktirio: 'Α', sha256: A }, { ktirio: 'Β', sha256: B }] }, orofoi: [{ id: '0' }, { id: '1' }, { id: 'ed' }], synoda: [{ paketo: 'ed', me: ['0'] }], layers: { ΤΟΙΧΟΙ: '#111111' }, materials: [{ layer: 'ΤΟΙΧΟΙ' }] });
const PAKETO = {
  ktiria: [{
    ktirio: 'K1', orofoi: [{ id: '1', onoma: 'Α΄', bbox: [0, 0, 0, 1, 1, 1] }], layers: { ΤΟΙΧΟΙ: '#222222', ΝΕΟ: '#333333' }, materials: [{ layer: 'ΤΟΙΧΟΙ' }, { layer: 'ΝΕΟ' }],
    stoixeia: { n: { kat: 'neo', sto_glb: true }, c: { kat: 'allaxe', sto_glb: true, eidi: ['geometria', 'yliko'] }, m: { kat: 'allaxe', sto_glb: true }, x: { kat: 'efyge' }, y: { kat: 'efyge' }, k: { kat: 'allaxe', sto_glb: false } },
    idiotites: { c: { Pset_Dokimi: { Pedio: 'νέα τιμή' } } },
  }],
};

/** Βάση στη μνήμη με το πρόχειρο, και οι πηγές της σελίδας πάνω της. */
function piges({ vasi = { Α: A, Β: B }, paketo = PAKETO, allo = {}, index = INDEX() } = {}) {
  const json = JSON.stringify(paketo), glb = Buffer.from('glb'), zitise = [];
  const kom = (b, j) => JSON.stringify({ sha: sha(b), gz: gzipSync(b).toString('base64'), ...(j && { json: 1 }) });
  const d = {
    info: JSON.stringify({ v: 1, id: 'i', ora: '2026-01-02T03:04:00Z', vasi, synopsi: { nea: 1, allaxan: 3, efygan: 2 }, kommatia: { paketo: sha(json), K1_1: sha(glb) } }),
    'k/k_paketo': kom(json, true), 'k/k_K1_1': kom(glb), ...allo,
  };
  const get = async p => { zitise.push(p); const v = d[p.replace('montela/ergo/proxeiro/', '')]; if (v instanceof Error) throw v; return { exists: () => v != null, val: () => v }; };
  return { ...meProxeiro({ index: async () => index, pigi: async id => ({ id }) }, { db: {}, ref: (_, p) => p, get, ergo: 'ergo' }), zitise, original: index };
}
const siopi = async f => { const p = console.warn; console.warn = () => {}; try { return await f(); } finally { console.warn = p; } };

test('το πρόχειρο δίνει τα κομμάτια του ως συνοδά πακέτα· το ευρετήριο δεν αλλάζει', async () => {
  const p = piges(), x = await (await p.index()).proxeiro();
  assert.deepEqual(p.original, INDEX());
  assert.deepEqual(x.orofoi.map(o => o.id), ['prox_K1_1']);
  assert.equal(x.orofoi[0].sha256, sha('glb'));
  assert.deepEqual(x.synoda, [{ paketo: 'prox_K1_1', me: ['1'] }]);
  assert.deepEqual(x.layers, { ΝΕΟ: '#333333' }, 'τα χρώματα της ζωντανής έκδοσης μένουν');
  assert.deepEqual(x.materials.map(m => m.layer), ['ΝΕΟ']);
  assert.equal(Buffer.from((await p.pigi('prox_K1_1')).u).toString(), 'glb');
  assert.deepEqual(await p.pigi('1'), { id: '1' }, 'οι όροφοι έρχονται από το μοντέλο');
});

test('χωρίς πρόχειρο, με άλλη ζωντανή έκδοση, ή χαλασμένο: κανένα πρόχειρο, χωρίς σφάλμα', async () => {
  for (const [ti, r] of Object.entries({
    'χωρίς πρόχειρο': { allo: { info: null } }, 'άλλο sha στο Β': { vasi: { Α: A, Β: A } }, 'μόνο το ένα κτίριο': { vasi: { Α: A } },
    'άρνηση ανάγνωσης': { allo: { info: new Error('PERMISSION_DENIED') } }, 'λείπει το πακέτο': { allo: { 'k/k_paketo': null } },
    'άλλο πακέτο': { allo: { 'k/k_paketo': JSON.stringify({ sha: 'x', gz: gzipSync('{}').toString('base64'), json: 1 }) } },
    'άγνωστος όροφος': { paketo: { ktiria: [{ ...PAKETO.ktiria[0], orofoi: [{ id: '9' }] }] } },
  })) { const p = piges(r); assert.equal(await siopi(async () => (await p.index()).proxeiro()), null, ti); }
  assert.equal(await piges({ index: null }).index(), null, 'έργο χωρίς μοντέλο');
  const p = piges({ vasi: { Α: B, Β: A } }); await (await p.index()).proxeiro();
  assert.equal(p.zitise.length, 1, 'πρόχειρο που δεν ισχύει δεν κατεβαίνει');
});

test('η βάση του προχείρου δεν διαβάζεται πριν ανοίξει το 3D, ούτε τα GLB πριν φανεί ο όροφός τους', async () => {
  const p = piges(), idx = await p.index();
  assert.deepEqual(p.zitise, [], 'η σελίδα πήρε το ευρετήριο χωρίς να διαβάσει τίποτα από το πρόχειρο');
  await idx.proxeiro();
  assert.deepEqual(p.zitise.map(x => x.split('proxeiro/')[1]), ['info', 'k/k_paketo']);
});

const FEATS = {
  0: [{ gid: 'x', ly: 'Τ' }, { gid: 'a', ly: 'Τ' }, { gid: 'm', ly: 'Τ' }], 1: [{ gid: 'c', ly: 'Τ' }, { gid: 'b', ly: 'Τ' }, { gid: 'k', ly: 'Τ' }, { gid: ['y', 'b2'], ly: 'Τ' }],
  prox_K1_1: () => [{ gid: 'n', ly: 'Τ' }, { gid: 'c', ly: 'Τ' }, { gid: 'm', ly: 'Τ' }],
};
/** Ο πυρήνας με τα πραγματικά modules ορατότητας, χωρίς σκηνή. */
async function neo(p = piges(), r = {}) {
  const idx = await p.index(), SEIRA = idx.orofoi.map(o => o.id);
  const ctx = { idx, r, SEIRA, FL: new Map(), orofos: '1', leitourgia: 'one', mazi: [], anaFortosi: [], zitaSxediasi() {}, ev: { emit() {} }, synoda: egkyraSynoda(idx.synoda, SEIRA) };
  Object.assign(ctx, oratoiTora(ctx, SEIRA));
  ctx.antikatastasi = antikatastasi(ctx);
  ctx.oratotita = oratotita(ctx);
  ctx.enimerosi = async () => { const v = ctx.oratoi(); for (const r of ctx.FL.values()) r.group.visible = v.includes(r.id); ctx.oratotita.antikatastasi(); };
  ctx.proxeiro = proxeiro3d(ctx);
  await ctx.proxeiro.etoimo;
  const fortose = async id => {
    const feats = typeof FEATS[id] === 'function' ? FEATS[id]() : FEATS[id];
    const r = { id, feats, kat: new KatastasiStoixeion(feats.length), group: { visible: ctx.oratoi().includes(id) }, meshes: [] };
    ctx.FL.set(id, r); ctx.anaFortosi.forEach(f => f(r)); ctx.oratotita.antikatastasi();
  };
  const kanali = k => id => ctx.FL.get(id).feats.map((_, i) => ctx.FL.get(id).kat.data[i * 4 + k]);
  return { ctx, api: ctx.proxeiro.api, fortose, kryfa: id => kanali(KANALI.kryfo)(id).map(v => +(v > 127)).join(''), xroma: kanali(KANALI.xroma) };
}

test('κρύβεται ό,τι έφυγε, και το αλλαγμένο μόλις έρθει το νέο του', async () => {
  const t = await neo();
  await t.fortose('1');
  assert.equal(t.kryfa('1'), '0010', 'όσο κατεβαίνει το πακέτο μένει το παλιό· αλλαγμένο χωρίς νέα γεωμετρία κρύβεται');
  await t.fortose('prox_K1_1');
  assert.equal(t.kryfa('1'), '1010', 'ενωμένο με στοιχείο που μένει δεν κρύβεται');
  t.ctx.orofos = '0'; await t.ctx.enimerosi(); await t.fortose('0');
  assert.equal(t.ctx.FL.get('prox_K1_1').group.visible, false);
  assert.equal(t.kryfa('0'), '101', 'όροφος με μόνο διαγραφές, και στοιχείο που πήγε σε άλλον όροφο');
});

test('πριν / μετά: τα πακέτα δεν φαίνονται ούτε στο «Όλο», και κάθε στοιχείο γυρίζει', async () => {
  const t = await neo();
  await t.fortose('1'); await t.fortose('prox_K1_1');
  assert.deepEqual(kartaPaketou('c').omades.find(o => o.onoma === 'Pset_Dokimi')?.grammes[0].timi, 'νέα τιμή');
  assert.equal(await t.api.prin(true), true);
  assert.equal(t.kryfa('1'), '0000');
  assert.equal(kartaPaketou('c'), null, 'στο «Πριν» η κάρτα δείχνει τις παλιές ιδιότητες');
  for (const l of ['one', 'upto', 'all']) { t.ctx.leitourgia = l; assert.ok(!t.ctx.oratoi().includes('prox_K1_1'), l); }
  await t.api.prin(false);
  assert.equal(t.kryfa('1'), '1010');
  assert.ok(t.ctx.oratoi().includes('prox_K1_1') && kartaPaketou('c'));
});

test('απομόνωση: ο όροφος έχει μαζί το κομμάτι του προχείρου, και ό,τι έκρυψε ο χρήστης ισχύει και στην άλλη όψη', async () => {
  const t = await neo();
  await t.fortose('0'); await t.fortose('1'); await t.fortose('prox_K1_1');
  t.ctx.oratotita.api.monoAuto({ orofos: '1' });
  assert.equal(t.kryfa('prox_K1_1'), '000');
  t.ctx.oratotita.api.monoAuto({ orofos: '0' });
  assert.equal(t.kryfa('prox_K1_1'), '111');
  t.ctx.oratotita.api.vale({}, true);
  await t.api.prin(true);
  t.ctx.oratotita.api.vale({ orofos: '1', id: 0 }, false);
  await t.api.prin(false);
  assert.equal(t.kryfa('prox_K1_1'), '010', 'το «c» κρύφτηκε στο «Πριν»');
  t.ctx.oratotita.api.vale({ orofos: 'prox_K1_1', id: 1 }, true);
  await t.api.prin(true);
  assert.equal(t.kryfa('1'), '0000');
});

test('χρώματα: νέο, έφυγε, άλλαξε· κάτω από τον κανόνα του χρήστη, πάνω από τα χρώματα όψεων· σβήνουν', async () => {
  const t = await neo(piges(), { xromataAllagon: true });
  await t.fortose('0'); await t.fortose('1'); await t.fortose('prox_K1_1');
  assert.deepEqual([t.xroma('prox_K1_1'), t.xroma('0'), t.xroma('1')], [[33, 35, 35], [34, 0, 35], [35, 0, 35, 34]]);
  const { kat } = t.ctx.FL.get('1');
  kat.valeVasi(0, 2); kat.valeVasi(1, 2);
  assert.deepEqual(t.xroma('1').slice(0, 2), [35, 18]);
  kat.valeXroma(0, 3); assert.equal(t.xroma('1')[0], 3);
  assert.equal(kat.xroma(3), 0, 'για τους κανόνες δεν είναι κανόνας');
  kat.valeXroma(0, 0);
  t.api.xromata(false);
  assert.deepEqual([t.xroma('prox_K1_1'), t.xroma('1')], [[0, 0, 0], [18, 18, 0, 0]]);
});

const XROMATA = { a: 0, b: 1, c: 0, e1: 1, e2: 1, d1: 0, d2: 1, h1: 1 };
/** Χρώματα όψης ενός πακέτου: φτιαχτός όροφος με όμοια στοιχεία «e» (ίδιο χρώμα), «d» (δύο χρώματα), «h» (ένα χωρίς χρώμα). */
function opsi(feats, stoixeia, alla = {}) {
  const orofos = [{ gid: 'a', n: 'ΤΟΙΧΟΣ_1', ly: 'Τ', mat: 'ΤΟΥΒΛΟ' }, { gid: 'e1', n: 'ΟΔΗΓΟΣ_1.01', ly: 'Κ', mat: 'ΡΟΛΟ' }, { gid: 'e2', n: 'ΟΔΗΓΟΣ_1.02', ly: 'Κ', mat: 'ΡΟΛΟ' },
    { gid: 'd1', n: 'ΤΕΛΑΡΟ_1', ly: 'Κ', mat: 'ΠΡΟΦΙΛ' }, { gid: 'd2', n: 'ΤΕΛΑΡΟ_2', ly: 'Κ', mat: 'ΠΡΟΦΙΛ' }, { gid: 'h1', n: 'ΠΟΔΙΑ_1', ly: 'Κ', mat: 'ΜΑΡΜΑΡΟ' }, { gid: 'h2', n: 'ΠΟΔΙΑ_2', ly: 'Κ', mat: 'ΜΑΡΜΑΡΟ' }];
  return xromataPaketou({ feats, allagi: g => stoixeia[g] ?? null, xroma: g => XROMATA[g] ?? null, orofos, palio: g => orofos.find(f => f.gid === g) ?? null, allaXromata: new Set(), ...alla });
}

test('χωρίς χρώματα αλλαγών: το αλλαγμένο κρατά το χρώμα του GlobalId του· με άλλο υλικό ή χρώμα στο IFC μένει το δικό του', () => {
  const toixos = mat => [{ gid: 'a', n: 'ΤΟΙΧΟΣ_1', ly: 'Τ', mat }], geo = { a: { kat: 'allaxe', eidi: ['geometria'] } }, yliko = { a: { kat: 'allaxe', eidi: ['yliko'] } };
  assert.deepEqual(opsi(toixos('ΤΟΥΒΛΟ'), geo), [0]);
  assert.deepEqual(opsi(toixos('ΤΟΥΒΛΟ'), geo, { orofos: null, palio: () => null }), [0], 'δεν περιμένει τον όροφο');
  assert.deepEqual(opsi(toixos('ΤΟΥΒΛΟ'), yliko), [0], 'ίδιο υλικό και χρώμα, μόνο άλλη γραφή στο IFC');
  assert.deepEqual(opsi(toixos('ΓΥΑΛΙ'), yliko), [null]);
  assert.deepEqual(opsi(toixos('ΤΟΥΒΛΟ'), yliko, { allaXromata: new Set(['ΤΟΥΒΛΟ']) }), [null]);
  assert.deepEqual(opsi(toixos('ΤΟΥΒΛΟ'), yliko, { palio: () => null }), [null], 'δεν ξέρουμε ακόμη το παλιό');
});

test('χωρίς χρώματα αλλαγών: το νέο παίρνει το χρώμα των ομοίων του μόνο όταν το έχουν όλα', () => {
  const neo = f => opsi([{ gid: 'n', ...f }], { n: { kat: 'neo' } })[0];
  assert.equal(neo({ n: 'ΟΔΗΓΟΣ_9.07', ly: 'Κ', mat: 'ΡΟΛΟ' }), 1);
  assert.equal(neo({ n: 'ΟΔΗΓΟΣ_9', ly: 'Κ', mat: 'ΑΛΛΟ' }), null);
  assert.equal(neo({ n: 'ΟΔΗΓΟΣ_9', ly: 'Τ', mat: 'ΡΟΛΟ' }), null);
  assert.equal(neo({ n: 'ΟΔΗΓΟΣ_9', ly: 'Κ', mat: 'ΡΟΛΟ', ifc: 'IfcSlab' }), null);
  assert.equal(neo({ n: 'ΤΕΛΑΡΟ_9', ly: 'Κ', mat: 'ΠΡΟΦΙΛ' }), null, 'δύο χρώματα');
  assert.equal(neo({ n: 'ΠΟΔΙΑ_9', ly: 'Κ', mat: 'ΜΑΡΜΑΡΟ' }), null, 'ένα όμοιο δεν έχει χρώμα όψης');
});

test('τα χρώματα όψης μπαίνουν στο πρόχειρο με όποια σειρά κι αν έρθουν, και φαίνονται όταν σβήσουν οι αλλαγές', async () => {
  for (const seira of [['1', 'prox_K1_1'], ['prox_K1_1', '1']]) {
    const t = await neo(piges(), { xromataAllagon: true }), json = JSON.stringify({ sxima: 'xromata_opseon/1', montelo: [A, B], xromata: [{ id: 't', onoma: 'Τ', xroma: '#112233' }, { id: 'g', onoma: 'Γ', xroma: '#445566' }], orofoi: { 0: { m: 1 }, 1: { c: 0, b: 0, k: 0, b2: 0 } } });
    Object.assign(t.ctx, { xromatismos: 'yliko', proSxediasi: [] });
    t.ctx.idx.xromata_opseon = { sha256: sha(json) }; t.ctx.r.fortosi = async () => ({ json });
    const x = xromataOpseon(t.ctx);
    await x.api.etoimo;
    for (const id of seira) await t.fortose(id);
    assert.deepEqual(t.xroma('prox_K1_1'), [33, 35, 35], 'τα χρώματα αλλαγών μένουν από πάνω');
    t.api.xromata(false);
    assert.deepEqual(t.xroma('1'), [17, 17, 17, 17]);
    assert.deepEqual(t.xroma('prox_K1_1'), [17, 17, 18], 'το νέο από τα όμοιά του, το «c» από τον εαυτό του, και το «m» που ήταν σε άλλον όροφο');
  }
});

test('shader: τα χρώματα αλλαγών φαίνονται και στις «Γραμμές», οι θέσεις τους δεν διαβάζουν την παλέτα βάσης', () => {
  const y = meKatastasi(new THREE.MeshLambertMaterial(), new KatastasiStoixeion(1), { value: new THREE.Color() });
  const sh = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: 'void main() {\n#include <color_fragment>\n#include <opaque_fragment>\n#include <premultiplied_alpha_fragment>' };
  y.onBeforeCompile(sh);
  assert.match(sh.fragmentShader, /uXarti\.w < 0\.5 && v3vasi <= 16\) diffuseColor\.rgb = uVasi/);
  assert.match(sh.fragmentShader, /if \(v3vasi > 16\) diffuseColor\.rgb = uAllages\[v3vasi - 17\]/);
  assert.match(sh.fragmentShader, /if \(v3vasi <= 16 && uXarti\.w > 0\.5 && uXarti\.w < 1\.5/);
  assert.equal(sh.uniforms.uAllages.value.length, 4);
});

test('κομμάτι που δεν ήρθε κλείνει όλο το πρόχειρο: μένει η εγκεκριμένη έκδοση', async () => {
  const t = await neo(piges(), { xromataAllagon: true });
  await t.fortose('1');
  await t.ctx.proxeiro.apetyxe();
  assert.equal(t.kryfa('1'), '0000');
  assert.deepEqual(t.xroma('1'), [0, 0, 0, 0]);
  assert.ok(!t.ctx.oratoi().includes('prox_K1_1'));
  t.api.prin(true); assert.equal(t.api.prin(), false, 'δεν ξανανοίγει');
});

test('η κάρτα λέει τι άλλαξε, και ότι η πόρτα δείχνεται κλειστή', () => {
  assert.equal(perigrafiAllagis({ kat: 'allaxe', eidi: ['geometria', 'yliko'], klasi: 'IfcWall' }), 'Πρόχειρο: άλλαξε (γεωμετρία, υλικό).');
  assert.match(perigrafiAllagis({ kat: 'neo', klasi: 'IfcDoor' }, {}), /νέο στοιχείο\. Στο πρόχειρο δείχνεται κλειστό/);
});

test('χωρίς πρόχειρο στη βάση ο προβολέας μένει όπως ήταν: ίδιοι όροφοι, συνοδά, ορατότητα και χρώματα, καμία ταινία', async () => {
  const t = await neo(piges({ allo: { info: null } })), arxiko = INDEX();
  await t.fortose('0'); await t.fortose('1');
  assert.equal(t.api, null);
  assert.deepEqual([t.ctx.SEIRA, t.ctx.synoda, t.ctx.idx.orofoi, t.ctx.idx.layers, t.ctx.idx.materials], [['0', '1', 'ed'], arxiko.synoda, arxiko.orofoi, arxiko.layers, arxiko.materials]);
  assert.deepEqual([t.kryfa('0'), t.kryfa('1'), t.xroma('0'), t.xroma('1')], ['000', '0000', [0, 0, 0], [0, 0, 0, 0]]);
  assert.equal(t.ctx.kleistaPaketa, undefined);
});

test('τα χρώματα αλλαγών είναι σβηστά στο άνοιγμα: κανένα στοιχείο δεν βάφεται, και το κουμπί τα ανάβει και τα σβήνει', async () => {
  assert.equal(ARXIKA_XROMATA_ALLAGON, false);
  const t = await neo(), tora = () => ['prox_K1_1', '0', '1'].map(t.xroma), sbista = [[0, 0, 0], [0, 0, 0], [0, 0, 0, 0]];
  for (const id of ['0', '1', 'prox_K1_1']) await t.fortose(id);
  assert.deepEqual([t.api.xromata(), t.api.katastasi().xromata, tora()], [false, false, sbista], 'χωρίς θέση αλλαγής: ούτε χρώμα ούτε σκούρες ακμές');
  await t.api.prin(true);
  assert.deepEqual(tora(), sbista, 'ούτε κόκκινα στο «Πριν»');
  await t.api.prin(false);
  t.api.xromata(true);
  assert.deepEqual(tora(), [[33, 35, 35], [34, 0, 35], [35, 0, 35, 34]]);
  t.api.xromata(false);
  assert.deepEqual(tora(), sbista);
});

test('τα χρώματα στο άνοιγμα είναι παράμετρος: της σελίδας, αλλιώς του ευρετηρίου του έργου, αλλιώς η προεπιλογή', async () => {
  const me = (r, x) => neo(piges({ index: { ...INDEX(), ...(x !== undefined && { xromata_allagon: x }) } }), r).then(t => t.api.xromata());
  assert.deepEqual([await me({}, true), await me({ xromataAllagon: false }, true), await me({ xromataAllagon: true }), await me({}, 'ναι')], [true, false, true, false]);
});

/** Όσο DOM χρειάζεται η ταινία. */
function psevdoDom() {
  const neo = tag => ({ tag, style: {}, paidia: [], idiotites: {}, akoei: {}, _t: '', ownerDocument: { createElement: neo },
    set textContent(v) { this._t = String(v); this.paidia = []; }, get textContent() { return this._t + this.paidia.map(p => (typeof p === 'string' ? p : p.style.display === 'none' ? '' : p.textContent)).join(''); },
    append(...x) { this.paidia.push(...x); }, setAttribute(k, v) { this.idiotites[k] = v; }, addEventListener(k, f) { this.akoei[k] = f; }, remove() {} });
  return neo('div');
}
test('ταινία με σβηστά χρώματα: τα πλήθη και η προειδοποίηση μένουν, το κουμπί λέει «σβηστά», το υπόμνημα των χρωμάτων φαίνεται μόνο αναμμένο', () => {
  let xromata = false;
  const api = { prin() {}, xromata(on) { if (on !== undefined) { xromata = on; t.grapse(); } return xromata; }, katastasi: () => ({ prin: false, xromata, apetyxe: false, ora: null, synopsi: { nea: 1, allaxan: 3, efygan: 2 }, simeia: true }) };
  const t = proxeiroTainia(psevdoDom(), api), ola = (x, l = []) => { if (x.style?.display !== 'none') { l.push(x); x.paidia?.forEach(p => ola(p, l)); } return l; };
  const koumpi = ola(t.stoixeio).find(x => x.tag === 'button' && x.textContent.startsWith('Χρώματα αλλαγών')), deigmata = () => ola(t.stoixeio).filter(x => x.style?.background?.startsWith('#')).length;
  const elegxos = (on, keimeno) => {
    assert.match(t.stoixeio.textContent, /Πρόχειρο.*1 νέα.*2 έφυγαν.*3 άλλαξαν.*προηγούμενης έκδοσης/);
    assert.deepEqual([koumpi.idiotites['aria-pressed'], koumpi.textContent.endsWith(keimeno), /εδώ άλλαξε/.test(t.stoixeio.textContent), deigmata() > 0], [String(on), true, on, on]);
  };
  elegxos(false, 'σβηστά');
  koumpi.akoei.click(); elegxos(true, 'ανοιχτά');
  koumpi.akoei.click(); elegxos(false, 'σβηστά');
});

test('σελίδα που δεν ζητά πρόχειρο είναι αδρανής', () => {
  const ctx = { idx: {}, anaFortosi: [] }, x = proxeiro3d(ctx);
  assert.deepEqual([x.api, x.einai('1'), x.kryfa({}), ctx.anaFortosi.length], [null, false, [], 0]);
});

const TRIGONO = [0, 0, 0, 10000, 0, 0, 0, 10000, 0], TETRAGONO = [0, 0, 0, 10000, 0, 0, 10000, 10000, 0, 0, 0, 0, 10000, 10000, 0, 0, 10000, 0];
/** Το ίδιο πρόχειρο με σημεία αλλαγής: «c» μικρή αλλαγή, «m» ό,τι δοθεί, «n» νέο. */
const meSimeia = m => { const k = PAKETO.ktiria[0]; return piges({ paketo: { ktiria: [{ ...k, monada_simeiou: 0.0001, stoixeia: { ...k.stoixeia, c: { ...k.stoixeia.c, simeio: { neo: TETRAGONO, efyge: TRIGONO } }, m } }] } }); };

test('δύο τόνοι: μικρή αλλαγή = απαλό στοιχείο με σημείο· μετακίνηση = όλο έντονο· μόνο ιδιότητες = απαλό, και το λέει η κάρτα', async () => {
  const m = { kat: 'allaxe', sto_glb: true };
  for (const [ti, x, xroma, keimeno] of [
    ['μετακίνηση', { ...m, eidi: ['geometria'], simeio: 'olo' }, 35, /Άλλαξε ή μετακινήθηκε σχεδόν ολόκληρο/],
    ['μόνο ιδιότητες', { ...m, eidi: ['idiotites'] }, 36, /\(ιδιότητες\)\. Το σχήμα του δεν άλλαξε/],
    ['κάτω από την ανοχή', { ...m, eidi: ['geometria'], simeio: {} }, 36, /ελάχιστα/],
    ['σχήμα χωρίς σημείο', { ...m, eidi: ['geometria'] }, 35, /σχεδόν ολόκληρο/],
  ]) {
    const t = await neo(meSimeia(x), { xromataAllagon: true });
    await t.fortose('1'); await t.fortose('prox_K1_1');
    const f = t.ctx.FL.get('prox_K1_1').feats;
    assert.deepEqual(t.xroma('prox_K1_1'), [33, 36, xroma], ti);
    assert.match(f[2].idiotites.perigrafi, keimeno, ti);
    assert.match(f[1].idiotites.perigrafi, /Το σημείο φαίνεται με τα «Χρώματα αλλαγών»/);
    assert.equal(t.api.katastasi().simeia, true);
  }
});

test('πακέτο χωρίς σημεία: ένας τόνος, όπως πριν', async () => {
  const t = await neo(piges(), { xromataAllagon: true });
  await t.fortose('1'); await t.fortose('prox_K1_1');
  assert.deepEqual(t.xroma('prox_K1_1'), [33, 35, 35]);
  assert.equal(t.api.katastasi().simeia, false);
  assert.doesNotMatch(t.ctx.FL.get('prox_K1_1').feats[1].idiotites.perigrafi, /σημείο|σχήμα/);
});

test('σημεία του πακέτου: μέτρα, κτίριο χωρίς σημεία δίπλα σε κτίριο με σημεία, χαλασμένη λίστα', () => {
  const s = (g, x) => ({ [g]: { kat: 'allaxe', eidi: ['geometria'], ...x } });
  const x = simeiaPaketou([{ monada_simeiou: 0.0001, stoixeia: { ...s('a', { simeio: { neo: TRIGONO } }), ...s('b', { simeio: { neo: [1, 2] } }), n: { kat: 'neo' } } }, { stoixeia: s('p') }]);
  assert.deepEqual([...x.get('a').neo], [0, 0, 0, 1, 0, 0, 0, 1, 0]);
  assert.deepEqual([x.get('a').efyge, x.get('b').neo, x.get('p'), x.has('n')], [null, null, 'olo', false]);
  assert.equal(simeiaPaketou([{ stoixeia: s('p') }]), null);
});

test('περίγραμμα σημείου: μόνο οι ακμές στο όριο, όχι η διαγώνιος', () => {
  assert.equal(perigrammaSimeiou(Float32Array.from(TETRAGONO, v => v / 1e4)).length, 4 * 6);
});

test('το σημείο ακολουθεί το στοιχείο του και το κουμπί χρωμάτων· στην εγκεκριμένη έκδοση μόνο ό,τι έφυγε', async () => {
  const t = await neo(meSimeia({ kat: 'allaxe', sto_glb: true, eidi: ['idiotites'] }));
  t.ctx.xromaEpilogis = { value: new THREE.Color() };
  const vale = id => {
    const f = typeof FEATS[id] === 'function' ? FEATS[id]() : FEATS[id], r = { id, feats: f, kat: new KatastasiStoixeion(f.length), group: new THREE.Group(), meshes: [] };
    t.ctx.FL.set(id, r); t.ctx.anaFortosi.forEach(g => g(r)); return r;
  };
  const n = vale('prox_K1_1'), p = vale('1'), [on] = n.group.children, [op] = p.group.children;
  assert.deepEqual([on.visible, op.visible], [false, false], 'σβηστά στο άνοιγμα: ούτε σημεία ούτε κομμάτια που έφυγαν');
  assert.deepEqual([on.children.length, op.children.length], [4, 2], 'επιφάνεια και περίγραμμα, για νέο και για ό,τι έφυγε');
  assert.deepEqual([on.children[0].geometry.getAttribute('position').count, [...new Set(on.children[0].geometry.getAttribute('fid').array)]], [6, [1]]);
  assert.deepEqual([on.children[0], on.children[2], op.children[0]].map(o => o.material.transparent), [false, true, true]);
  const sh = { uniforms: {}, vertexShader: '#include <begin_vertex>\n#include <project_vertex>', fragmentShader: 'void main() {\n#include <color_fragment>' };
  on.children[1].material.onBeforeCompile(sh);
  assert.equal(sh.uniforms.uKat, n.kat.uniforms.uKat, 'κρυφό στοιχείο, κρυφό σημείο');
  assert.match(sh.fragmentShader, /v3kat\.r > 0\.5[^\n]*discard/);
  t.api.xromata(true); assert.deepEqual([on.visible, op.visible], [true, true]);
  t.api.xromata(false); assert.deepEqual([on.visible, op.visible], [false, false]);
  t.ctx.proxeiro.katastrofi();
  assert.deepEqual([n.group.children.length, p.group.children.length], [0, 0]);
});

test('αλλαγμένο μπροστά σε αλλαγμένο: οι ακμές του προχείρου γίνονται σκούρες, και ξεχωρίζουν από κάθε χρώμα αλλαγής', () => {
  const y = meKatastasi(new THREE.LineBasicMaterial(), new KatastasiStoixeion(1), { value: new THREE.Color() }, { uPx: { value: 1 } });
  const sh = { uniforms: {}, vertexShader: '#include <begin_vertex>\n#include <project_vertex>', fragmentShader: 'void main() {\n#include <color_fragment>' };
  y.onBeforeCompile(sh);
  assert.match(sh.fragmentShader, /if \(v3vasi > 16\) diffuseColor = vec4\(uPerigramma/);
  const fos = x => { const c = new THREE.Color(x); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; }, adithesi = (a, b) => (Math.max(fos(a), fos(b)) + 0.05) / (Math.min(fos(a), fos(b)) + 0.05);
  for (const x of XROMATA_ALLAGON) assert.ok(adithesi(x, XROMATA_SIMEIOU.perigramma) >= 3, `${x} (WCAG 1.4.11)`);
  assert.ok(adithesi(XROMATA_SIMEIOU.stoixeio, XROMATA_SIMEIOU.neo) > 1.2, 'οι δύο τόνοι διαφέρουν και στη φωτεινότητα');
});
