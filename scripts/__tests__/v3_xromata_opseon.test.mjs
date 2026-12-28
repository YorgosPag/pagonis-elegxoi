// ΟΨ-ΧΡΩΜ-01: χρώματα όψεων ως βάση στη GPU (ylika.js), κάτω από τους κανόνες του χρήστη· έλεγχος sha και μοντέλου· ανέβασμα
// δίπλα στο μοντέλο. Συνθετικά στοιχεία, χωρίς browser.
import './v3_three.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const THREE = await import('three');
const { KatastasiStoixeion, KANALI, meKatastasi } = await import('../../public/v3/ylika.js');
const { kanonesXromatos } = await import('../../public/v3/kanones_xromatos.js');
const { MINYMATA_XROMATON, xromataOpseon } = await import('../../public/v3/xromata_opseon.js');
const { SXIMA_XROMATON, idioMontelo } = await import('../../public/v3/xromata_opseon_sxima.js');
const { euretirioSelidas } = await import('../../public/v3/selides_3d.js');
const { arxeiaXromaton, etoimaseXromata } = await import('../xromata_opseon_etoimasia.mjs');
const { etoimase } = await import('../montela_etoimasia.mjs');

const sha = t => createHash('sha256').update(t).digest('hex'), A = 'a'.repeat(64), B = 'b'.repeat(64);
const TOIXOS = 'T'.repeat(22), TZAMI = 'G'.repeat(22), MESA = 'M'.repeat(22);
const DEDOMENA = (alla = {}) => ({ sxima: SXIMA_XROMATON, montelo: [A, B], xromata: [{ id: 't', onoma: 'Τοίχοι', xroma: '#112233' }, { id: 'g', onoma: 'Τζάμια', xroma: '#aabbcc' }], orofoi: { 1: { [TOIXOS]: 0, [TZAMI]: 1 } }, ...alla });
const FEATS = [{ gid: TOIXOS, ifc: 'IfcWall' }, { gid: ['x', TZAMI], ifc: 'IfcPlate' }, { gid: MESA, ifc: 'IfcWall' }];
const INDEX = json => ({ pigi: { ktiria: [{ sha256: B }, { sha256: A }] }, xromata_opseon: { sha256: sha(json) } });

function neo({ d = DEDOMENA(), idx = null, xromatismos = 'yliko', styl = null, tropos = 'skiasi' } = {}) {
  const json = JSON.stringify(d), minymata = [], zitise = [];
  const ctx = {
    FL: new Map(), anaFortosi: [], proSxediasi: [], zitaSxediasi() {}, oratoi: () => ['1'], xromatismos, styl, emfanisi: { api: () => ctx.tropos }, tropos,
    idx: idx ?? INDEX(json), minima: { deixe: t => minymata.push(t) }, r: { fortosi: async id => { zitise.push(id); return { sha: sha(json), json }; } },
  };
  const kanones = kanonesXromatos(ctx), x = xromataOpseon(ctx);
  const rec = { id: '1', feats: FEATS, kat: new KatastasiStoixeion(FEATS.length), meshes: [] };
  const fortose = () => { ctx.FL.set('1', rec); ctx.anaFortosi.forEach(f => f(rec)); };
  const A_ = () => FEATS.map((_, i) => rec.kat.data[i * 4 + KANALI.xroma]), kare = () => { ctx.proSxediasi.forEach(f => assert.equal(f(), false)); return rec.kat.uniforms.uVasiOn.value; };
  return { ctx, x, api: x.api, kanones: kanones.api, rec, fortose, A: A_, kare, minymata, zitise };
}
const siopi = async f => { const p = console.warn; console.warn = () => {}; try { return await f(); } finally { console.warn = p; } };

test('χρώμα βάσης από GlobalId, όροφος πριν ή μετά τα δεδομένα· στοιχείο χωρίς χρώμα μένει ως έχει', async () => {
  for (const prin of [true, false]) {
    const t = neo();
    if (prin) t.fortose();
    assert.equal(await t.api.etoimo, true);
    if (!prin) t.fortose();
    assert.deepEqual(t.A(), [17, 18, 0], 'πάνω από τις 16 θέσεις των κανόνων');
    assert.equal(t.rec.kat.xroma(0), 0, 'δεν είναι χρώμα κανόνα');
    assert.equal('#' + t.rec.kat.uniforms.uVasi.value[1].getHexString(), '#aabbcc');
    assert.equal(t.kare(), 1, 'φαίνεται από προεπιλογή στα χρώματα υλικού');
    assert.deepEqual(t.api.katastasi().stoixeia, { 1: 2 });
  }
});

test('ο κανόνας του χρήστη πάει από πάνω, και όταν φύγει ξαναφαίνεται η βάση· επιλογή και κρυφά ανέπαφα', async () => {
  const t = neo();
  t.fortose(); await t.api.etoimo;
  t.rec.kat.set(0, KANALI.epilogi, true); t.rec.kat.set(1, KANALI.kryfo, true);
  t.kanones.vale({ onoma: 'Τ', kanones: [{ etiketa: 'Τοίχοι', synthikes: [{ idiotita: 'klasi', telestis: 'isa', timi: 'IfcWall' }], xroma: '#ff0000' }] });
  assert.deepEqual(t.A(), [1, 18, 1]);
  t.rec.kat.valeVasi(0, 2);
  assert.equal(t.A()[0], 1, 'νέα βάση δεν σβήνει τον κανόνα');
  t.kanones.katharise();
  assert.deepEqual(t.A(), [18, 18, 0]);
  assert.ok(t.rec.kat.get(0, KANALI.epilogi) && t.rec.kat.get(1, KANALI.kryfo));
  t.rec.kat.valeVasi(99, 1); t.rec.kat.valeVasi(0, 17);
  assert.equal(t.A()[0], 0, 'θέση έξω από την παλέτα = κανένα');
});

test('πότε φαίνονται: υλικό ή ρεαλιστική· όχι ανά επίπεδο, όχι στο «Σχηματικό», όχι όταν σβήσουν', async () => {
  const t = neo();
  t.fortose(); await t.api.etoimo;
  const v = (alla, on) => { Object.assign(t.ctx, { xromatismos: 'yliko', styl: null, tropos: 'skiasi' }, alla); assert.equal(t.kare(), on, JSON.stringify(alla)); };
  v({}, 1); v({ xromatismos: 'layer' }, 0); v({ xromatismos: 'layer', tropos: 'realistiki' }, 1); v({ styl: {} }, 0); v({ styl: {}, tropos: 'realistiki' }, 0); v({}, 1);
  assert.equal(t.api.orata(false), false); assert.equal(t.kare(), 0); assert.equal(t.api.orata(true), true);
  t.x.katastrofi();
  assert.equal(t.ctx.proSxediasi.length, 0);
});

test('άλλο μοντέλο ή χαλασμένα δεδομένα: δεν μπαίνει τίποτα και η σελίδα το λέει· χωρίς δήλωση ούτε λήψη', () => siopi(async () => {
  for (const [r, sfalma] of [[{ d: DEDOMENA({ montelo: [A, 'c'.repeat(64)] }) }, 'alloMontelo'], [{ d: DEDOMENA({ montelo: [] }) }, 'alloMontelo'],
    [{ idx: { ...INDEX('x') } }, 'lathos'], [{ d: DEDOMENA({ sxima: 'allo/9' }) }, 'lathos']]) {
    const t = neo(r);
    t.fortose();
    assert.equal(await t.api.etoimo, false);
    assert.deepEqual([t.A(), t.kare(), t.minymata, t.api.katastasi().sfalma], [[0, 0, 0], 0, [MINYMATA_XROMATON[sfalma]], sfalma]);
  }
  const xoris = neo({ idx: { pigi: {} } });
  assert.equal(await xoris.api.etoimo, false);
  assert.deepEqual([xoris.zitise, xoris.minymata, xoris.api.katastasi().energo], [[], [], false]);
  assert.equal(idioMontelo([A], {}), false); assert.equal(idioMontelo([B, A], INDEX('')), true);
}));

test('shader: η βάση φεύγει από το κανάλι A πριν τη ρωτήσει κανείς, πριν από τον κανόνα, και όχι στις «Γραμμές»', () => {
  const kat = new KatastasiStoixeion(4), f = (e = {}) => {
    const m = meKatastasi(new THREE.MeshLambertMaterial(), kat, { value: new THREE.Color() }, e), sh = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader };
    m.onBeforeCompile(sh); return sh;
  };
  const sh = f(), t = sh.fragmentShader, vasi = t.indexOf('diffuseColor.rgb = uVasi[v3vasi - 1]');
  assert.equal(sh.uniforms.uVasi, kat.uniforms.uVasi); assert.equal(sh.uniforms.uVasiOn, kat.uniforms.uVasiOn);
  assert.ok(vasi > 0 && t.indexOf('v3kat.a = 0.0') < vasi && vasi < t.indexOf('diffuseColor.rgb = uPaleta[v3xr - 1]'));
  assert.match(t, /v3vasi > 0 && uVasiOn > 0\.5 && uXarti\.w < 0\.5/);
  const akmes = f({ uPx: { value: 1 } }).fragmentShader;
  assert.ok(akmes.includes('v3kat.a = 0.0') && akmes.indexOf('v3kat = k2') < akmes.indexOf('v3kat.a = 0.0') && !akmes.includes('uVasi[v3vasi'));
  const orio = Number(t.match(/v3kat\.a > ([\d.]+)/)[1]);
  assert.ok(orio > 16 / 255 && orio < 17 / 255);
});

test('η σελίδα κατασκευής δεν τα ζητά: δικά της χρώματα συνεργείων', () => {
  const idx = { orofoi: [{ id: '1' }], synoda: [], ...INDEX('') };
  assert.equal(euretirioSelidas(idx, 'kataskevi').xromata_opseon, undefined);
  assert.ok(euretirioSelidas(idx, 'teleiomeno').xromata_opseon);
});

test('ανέβασμα: δίπλα στο μοντέλο με δήλωση στο ευρετήριο· λάθος ή άλλο IFC μένει έξω με μήνυμα', () => {
  const orio = (a, t) => t.length, glb = Buffer.from('glb'), fakelos = d => {
    const f = mkdtempSync(join(tmpdir(), 'xromata-'));
    writeFileSync(join(f, 'montelo_3d_1.glb'), glb);
    writeFileSync(join(f, 'montelo_3d_index.json'), JSON.stringify({ orofoi: [{ id: '1', sha256: sha(glb) }], pigi: { ktiria: [{ sha256: A }, { sha256: B }] } }));
    if (d) writeFileSync(join(f, 'xromata_opseon.json'), typeof d === 'string' ? d : JSON.stringify(d));
    return f;
  };
  const xoris = fakelos();
  assert.deepEqual([etoimaseXromata(xoris, 'montelo_3d_index.json', orio), arxeiaXromaton(xoris)], [{ xromata: null, minymata: [] }, []]);
  assert.equal(JSON.parse(etoimase(xoris).dedomena.index).xromata_opseon, undefined);
  const f = fakelos(DEDOMENA()), { xromata, minymata } = etoimaseXromata(f, 'montelo_3d_index.json', orio), { dedomena } = etoimase(f, { xromata });
  assert.deepEqual([minymata, arxeiaXromaton(f), xromata.stoixeia], [[], ['xromata_opseon.json'], 2]);
  const t = JSON.parse(dedomena.xromata_opseon);
  assert.equal(t.sha, sha(t.json)); assert.deepEqual(JSON.parse(dedomena.index).xromata_opseon, { sha256: t.sha });
  for (const [d, re] of [[DEDOMENA({ montelo: [A] }), /άλλο IFC/], [DEDOMENA({ orofoi: { 1: { [TOIXOS]: 7 } } }), /δεν υπάρχει στη λίστα/], [DEDOMENA({ sxima: 'x' }), /άγνωστη μορφή/], [DEDOMENA({ xromata: [{ xroma: 'κόκκινο' }] }), /#rrggbb/], ['{', /ανεβαίνει χωρίς αυτά/]]) {
    const r = etoimaseXromata(fakelos(d), 'montelo_3d_index.json', orio);
    assert.equal(r.xromata, null); assert.match(r.minymata.join(), re);
  }
});
