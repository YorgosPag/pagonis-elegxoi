// Δοκιμές του ΚΛΑΣΗ-02 (scripts/glb_klasi.mjs + montela.mjs): εμπλουτισμός, ταυτοδυναμία, ασφαλής υποχώρηση σε κάθε
// αποτυχία. Χωρίς Python και χωρίς σύνδεση: η εντολή glb-klasi αντικαθίσταται από ψεύτικη, σε JS, με την ίδια συμπεριφορά
// (αλλάζει μόνο το JSON chunk, ξαναγράφει bytes / sha256 του index, γράφει glb_klasi.json, ίδια είσοδος ⇒ ίδια bytes).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { ORIO_GLB_KLASI_MS, SIMA_XORIS_KLASI, deikse, emploutise, rythmiseis } from '../glb_klasi.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const sha = b => createHash('sha256').update(b).digest('hex');
const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });
const neos = () => { const f = mkdtempSync(join(tmpdir(), 'glbk-')); fakeloi.push(f); return f; };

// ---- GLB 2.0 (ISO/IEC 12113:2022): header + JSON chunk + BIN chunk
function grapseGlb(js, bin) {
  let j = Buffer.from(JSON.stringify(js), 'utf8');
  j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 0x20)]);
  const kef = (n, t) => { const b = Buffer.alloc(8); b.writeUInt32LE(n, 0); b.writeUInt32LE(t, 4); return b; };
  const soma = Buffer.concat([kef(j.length, 0x4E4F534A), j, kef(bin.length, 0x004E4942), bin]);
  const h = Buffer.alloc(12); h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(12 + soma.length, 8);
  return Buffer.concat([h, soma]);
}
function diavaseGlb(b) {
  const n = b.readUInt32LE(12);
  const js = JSON.parse(b.subarray(20, 20 + n).toString('utf8'));
  return { js, bin: b.subarray(20 + n + 8) };
}

const IFC = { G1: ['IfcWall.STANDARD', 'Τοίχος 25', null], G2: ['IfcRailing.NOTDEFINED', 'Κάγκελο', 'G9'] };

/** Ψεύτικη glb-klasi: ίδιο συμβόλαιο με την πραγματική (pagonis_bim/glb_klasi/emploutismos.py). */
function pseytikiGlbKlasi(eisodos, exodos, { xalase } = {}) {
  mkdirSync(exodos);
  const ix = JSON.parse(readFileSync(join(eisodos, 'montelo_3d_index.json'), 'utf8'));
  const synolo = { glb: 0, features: 0, me_gid: 0, agnosta_gid: 0, alla_chunks_idia: xalase !== 'bin' };
  for (const a of readdirSync(eisodos).filter(x => /^montelo_3d_.+\.glb$/.test(x)).sort()) {
    const { js, bin } = diavaseGlb(readFileSync(join(eisodos, a)));
    for (const ft of js.meshes[0].extras.features) {
      synolo.features++;
      if (!ft.gid) continue;
      synolo.me_gid++;
      [ft.ifc, ft.typos, ft.goneas] = IFC[ft.gid] ?? (synolo.agnosta_gid++, [null, null, null]);
    }
    const neo = grapseGlb(js, bin);
    writeFileSync(join(exodos, a), neo);
    synolo.glb++;
    const o = ix.orofoi.find(x => `montelo_3d_${x.id}.glb` === a);
    if (o) { o.bytes = neo.length; o.sha256 = xalase === 'sha' ? '0'.repeat(64) : sha(neo); }
  }
  writeFileSync(join(exodos, 'montelo_3d_index.json'), JSON.stringify(ix, null, 1));
  writeFileSync(join(exodos, 'glb_klasi.json'), JSON.stringify({ v: 1, synolo }));
}

/** Runner στη θέση του trexeMeOrio: ελέγχει τα ορίσματα όπως θα πήγαιναν στην Python. */
function runner(kliseis, epiloges = {}) {
  return (entoli, orismata, orio, ep) => {
    kliseis.push({ entoli, orismata, orio, ep });
    assert.deepEqual(orismata.slice(0, 3), ['-m', 'pagonis_bim', 'glb-klasi']);
    if (epiloges.etimedout) return { status: null, signal: 'SIGTERM', stdout: '', stderr: '', error: Object.assign(new Error('spawnSync C:\\Windows\\node.exe ETIMEDOUT'), { code: 'ETIMEDOUT' }) };
    if (epiloges.status) return { status: epiloges.status, stdout: '', stderr: epiloges.stderr ?? '' };
    if (!epiloges.tipota) pseytikiGlbKlasi(orismata[3], orismata[5], epiloges);
    return { status: 0, stdout: '', stderr: '' };
  };
}

function stisimo() {
  const R = neos();
  const m = join(R, 'ΜΟΝΤΕΛΟ_3D');
  mkdirSync(m);
  const orofoi = [];
  for (const [id, gids] of [['0', ['G1', null]], ['st', ['G2', 'G7']]]) {
    const js = { asset: { version: '2.0' }, meshes: [{ extras: { features: gids.map((gid, i) => ({ onoma: `x${i}`, ...(gid ? { gid } : {}) })) } }] };
    const b = grapseGlb(js, Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]));
    writeFileSync(join(m, `montelo_3d_${id}.glb`), b);
    orofoi.push({ id, bytes: b.length, sha256: sha(b) });
  }
  writeFileSync(join(m, 'montelo_3d_index.json'), JSON.stringify({ v: 1, orofoi }, null, 1));
  const ifc = join(R, 'model.ifc');
  writeFileSync(ifc, 'ISO-10303-21;');
  const tmp = join(R, 'tmp');
  mkdirSync(tmp);
  const rythm = { ifc, python: process.execPath, pagonis_bim: R };
  const fotografia = () => Object.fromEntries(readdirSync(m).map(a => [a, sha(readFileSync(join(m, a)))]));
  return { R, m, ifc, tmp, rythm, fotografia };
}
const olaTaBytes = f => Object.fromEntries(readdirSync(f).filter(a => a.startsWith('montelo_3d_')).map(a => [a, readFileSync(join(f, a)).toString('base64')]));

describe('ΚΛΑΣΗ-02: glb-klasi πριν από το ανέβασμα του μοντέλου 3D', () => {
  test('χωρίς "glb_klasi" στο config.json: καμία κλήση, ο ίδιος φάκελος, καμία γραμμή', () => {
    const s = stisimo(), k = [];
    assert.deepEqual(emploutise(s.m, null, s.tmp, { trexe: runner(k) }), { fakelos: s.m, minyma: null });
    assert.equal(k.length, 0);
  });

  test('εμπλουτισμός: ifc / typos / goneas στα features, νέο sha256 στο index, η είσοδος ΔΕΝ αλλάζει', () => {
    const s = stisimo(), k = [], prin = s.fotografia();
    const { fakelos, minyma } = emploutise(s.m, s.rythm, s.tmp, { trexe: runner(k) });
    assert.notEqual(fakelos, s.m);
    assert.ok(fakelos.startsWith(s.tmp), 'η έξοδος μόνο μέσα στον προσωρινό φάκελο');
    assert.match(minyma, /^✓ glb-klasi: .* 3\/4 στοιχεία \(2 GLB, σε \d+,\d''\) · ⚠ 1 GlobalId δεν υπάρχουν στο IFC/);
    assert.deepEqual(s.fotografia(), prin, 'ο φάκελος του μοντέλου έμεινε ίδιος byte προς byte');
    // κλήση: Python του pagonis-bim, PYTHONPATH = src, utf-8, όριο, cwd = προσωρινός
    assert.equal(k.length, 1);
    assert.equal(k[0].entoli, process.execPath);
    assert.deepEqual(k[0].orismata.slice(3), [join(s.tmp, 'glb_klasi_eisodos'), s.ifc, fakelos]);
    assert.deepEqual(readdirSync(join(s.tmp, 'glb_klasi_eisodos')), readdirSync(s.m), 'η εντολή δουλεύει σε αντίγραφο');
    assert.equal(k[0].orio, ORIO_GLB_KLASI_MS);
    assert.ok(k[0].ep.env.PYTHONPATH.startsWith(s.R));
    assert.equal(k[0].ep.env.PYTHONIOENCODING, 'utf-8');
    assert.equal(k[0].ep.cwd, s.tmp);
    const { js } = diavaseGlb(readFileSync(join(fakelos, 'montelo_3d_st.glb')));
    assert.deepEqual(js.meshes[0].extras.features[0], { onoma: 'x0', gid: 'G2', ifc: 'IfcRailing.NOTDEFINED', typos: 'Κάγκελο', goneas: 'G9' });
    const ix = JSON.parse(readFileSync(join(fakelos, 'montelo_3d_index.json'), 'utf8'));
    for (const o of ix.orofoi) assert.equal(o.sha256, sha(readFileSync(join(fakelos, `montelo_3d_${o.id}.glb`))));
  });

  test('ταυτοδύναμο: δύο ανεβάσματα ⇒ ίδια bytes· τα εμπλουτισμένα ξανά από την εντολή ⇒ ίδια bytes', () => {
    const s = stisimo();
    const a = emploutise(s.m, s.rythm, s.tmp, { trexe: runner([]) });
    const tmp2 = join(s.R, 'tmp2'); mkdirSync(tmp2);
    const b = emploutise(s.m, s.rythm, tmp2, { trexe: runner([]) });
    assert.deepEqual(olaTaBytes(b.fakelos), olaTaBytes(a.fakelos));
    const tmp3 = join(s.R, 'tmp3'); mkdirSync(tmp3);
    const c = emploutise(a.fakelos, s.rythm, tmp3, { trexe: runner([]) });
    assert.deepEqual(olaTaBytes(c.fakelos), olaTaBytes(a.fakelos));
  });

  const apotyxies = [
    ['η εντολή βγαίνει με σφάλμα', { status: 1, stderr: 'ModuleNotFoundError: No module named ifcopenshell' }, /η εντολή απέτυχε: ModuleNotFoundError/],
    ['λήξη χρόνου', { status: 124, stderr: "ΛΗΞΗ ΧΡΟΝΟΥ: δεν τελείωσε σε 120''" }, /ΛΗΞΗ ΧΡΟΝΟΥ/],
    // #280: έληξε το εξωτερικό χρονόμετρο του spawnSync → όχι «spawnSync … ETIMEDOUT» αλλά τι σημαίνει
    ['ETIMEDOUT του spawnSync', { etimedout: true }, /η εντολή απέτυχε: δεν τελείωσε ούτε σε 120'' \(συνήθως ~10''\), και η διεργασία έκλεισε αναγκαστικά/],
    ['0 αλλά καμία έξοδος', { tipota: true }, /λείπει το montelo_3d_index\.json από την έξοδο/],
    ['λάθος sha256 στο index της εξόδου', { xalase: 'sha' }, /το sha256 δεν είναι αυτό του index/],
    ['άλλαξε η γεωμετρία', { xalase: 'bin' }, /η γεωμετρία \(BIN\) δεν έμεινε ίδια/],
  ];
  for (const [onoma, ep, re] of apotyxies) {
    test(`αποτυχία (${onoma}): ανεβαίνει ο αρχικός φάκελος, με προειδοποίηση, χωρίς σφάλμα`, () => {
      const s = stisimo(), prin = s.fotografia();
      const { fakelos, minyma } = emploutise(s.m, s.rythm, s.tmp, { trexe: runner([], ep) });
      assert.equal(fakelos, s.m);
      assert.match(minyma, /^⚠ ΠΡΟΕΙΔΟΠΟΙΗΣΗ glb-klasi: /);
      assert.match(minyma, re);
      assert.match(minyma, /ανεβαίνει όπως είναι, ΧΩΡΙΣ κλάση IFC/);
      assert.ok(minyma.includes(SIMA_XORIS_KLASI), 'το σήμα που βλέπει το sygxronismos.mjs για νέα δοκιμή (#280)');
      assert.doesNotMatch(minyma, /spawnSync/);
      assert.deepEqual(s.fotografia(), prin);
    });
  }

  test('αποτυχία πριν από την κλήση (IFC / Python λείπει, χαλασμένη ρύθμιση): καμία κλήση, ο αρχικός φάκελος', () => {
    const s = stisimo(), k = [];
    for (const [r, re] of [
      [{ ...s.rythm, ifc: join(s.R, 'den_yparxei.ifc') }, /δεν βρέθηκε το IFC/],
      [{ ...s.rythm, python: join(s.R, 'python.exe') }, /δεν βρέθηκε η Python/],
      ['C:/model.ifc', /δεν είναι αντικείμενο/],
      [{ ifc: 'model.ifc' }, /"glb_klasi\.ifc" .* δεν είναι πλήρης διαδρομή/],
    ]) {
      const { fakelos, minyma } = emploutise(s.m, r, s.tmp, { trexe: runner(k) });
      assert.equal(fakelos, s.m);
      assert.match(minyma, re);
    }
    assert.equal(k.length, 0);
  });

  test('#280 deikse: ETIMEDOUT με το όριο που δόθηκε· με stderr, και οι γραμμές του· αλλιώς ίδια συμπεριφορά', () => {
    const lixi = { status: null, stdout: '', stderr: "ΛΗΞΗ ΧΡΟΝΟΥ: δεν τελείωσε σε 60''", error: Object.assign(new Error('spawnSync x ETIMEDOUT'), { code: 'ETIMEDOUT' }) };
    assert.match(deikse(lixi, 60_000), /^δεν τελείωσε ούτε σε 60'' .* · ΛΗΞΗ ΧΡΟΝΟΥ: δεν τελείωσε σε 60''$/);
    assert.doesNotMatch(deikse(lixi, 60_000), /spawnSync/);
    assert.equal(deikse({ status: 124, stdout: '', stderr: "ΛΗΞΗ ΧΡΟΝΟΥ: δεν τελείωσε σε 120''" }), "ΛΗΞΗ ΧΡΟΝΟΥ: δεν τελείωσε σε 120''");
    assert.equal(deikse({ status: 2, stdout: '', stderr: '' }), 'κωδικός 2');
    assert.equal(deikse({ status: null, error: new Error('spawn x ENOENT') }), 'spawn x ENOENT');
  });

  test('ρυθμίσεις: καμία προεπιλογή στον κώδικα (ADR-0003) — και τα τρία πεδία υποχρεωτικά', () => {
    const prin = { python: process.env.PAGONIS_GLB_KLASI_PYTHON, pagonis_bim: process.env.PAGONIS_GLB_KLASI_PAGONIS_BIM };
    try {
      delete process.env.PAGONIS_GLB_KLASI_PYTHON;
      delete process.env.PAGONIS_GLB_KLASI_PAGONIS_BIM;
      assert.equal(rythmiseis(null), null);
      const ifc = process.platform === 'win32' ? 'C:/x.ifc' : '/x.ifc';
      assert.throws(() => rythmiseis({ ifc }), /glb_klasi\.python.*πλήρης διαδρομή/);
      assert.throws(() => rythmiseis({ ifc, python: ifc }), /glb_klasi\.pagonis_bim.*πλήρης διαδρομή/);
      const r = rythmiseis({ ifc, python: ifc, pagonis_bim: ifc });
      assert.deepEqual(r, { ifc, python: ifc, pagonis_bim: ifc });
    } finally {
      for (const [k, v] of Object.entries(prin)) {
        const onoma = `PAGONIS_GLB_KLASI_${k.toUpperCase()}`;
        if (v === undefined) delete process.env[onoma]; else process.env[onoma] = v;
      }
    }
  });

  test('ρυθμίσεις: "python"/"pagonis_bim" και από PAGONIS_GLB_KLASI_* όταν λείπουν από το config.json· το "ifc" όχι', () => {
    const ifc = process.platform === 'win32' ? 'C:/x.ifc' : '/x.ifc';
    const kalo = process.platform === 'win32' ? 'C:/y.exe' : '/y';
    const prin = { python: process.env.PAGONIS_GLB_KLASI_PYTHON, pagonis_bim: process.env.PAGONIS_GLB_KLASI_PAGONIS_BIM };
    try {
      process.env.PAGONIS_GLB_KLASI_PYTHON = kalo;
      process.env.PAGONIS_GLB_KLASI_PAGONIS_BIM = kalo;
      assert.deepEqual(rythmiseis({ ifc }), { ifc, python: kalo, pagonis_bim: kalo });
      assert.deepEqual(rythmiseis({ ifc, python: ifc, pagonis_bim: ifc }), { ifc, python: ifc, pagonis_bim: ifc }); // το config.json προηγείται
      delete process.env.PAGONIS_GLB_KLASI_PYTHON;
      assert.throws(() => rythmiseis({ ifc, pagonis_bim: ifc }), /glb_klasi\.python.*πλήρης διαδρομή/);
    } finally {
      for (const [k, v] of Object.entries(prin)) {
        const onoma = `PAGONIS_GLB_KLASI_${k.toUpperCase()}`;
        if (v === undefined) delete process.env[onoma]; else process.env[onoma] = v;
      }
    }
  });

  test('montela.mjs --elegxos: αποτυχία του glb-klasi δεν σταματά τον έλεγχο (προειδοποίηση + τα GLB όπως είναι)', () => {
    const s = stisimo();
    mkdirSync(join(s.R, 'scripts'));
    mkdirSync(join(s.R, 'public'));
    for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) copyFileSync(join(REPO, 'scripts', a), join(s.R, 'scripts', a));
    copyFileSync(join(REPO, 'public/arxeia.js'), join(s.R, 'public/arxeia.js'));
    mkdirSync(join(s.R, 'public/v3'));
    copyFileSync(join(REPO, 'public/v3/kodikos_akinitou.js'), join(s.R, 'public/v3/kodikos_akinitou.js'));   // το arxeia.js το ξαναεξάγει
    const trexe = glb_klasi => {
      writeFileSync(join(s.R, 'config.json'), JSON.stringify({ erga: { dokimi: { fakelos: s.R, montela: s.m, ...(glb_klasi ? { glb_klasi } : {}) } } }));
      return spawnSync(process.execPath, [join(s.R, 'scripts/montela.mjs'), 'dokimi', '--elegxos'], { cwd: s.R, encoding: 'utf8', env: { ...process.env, PAGONIS_CONFIG: undefined } });
    };
    // Python = node: το «-m pagonis_bim» αποτυγχάνει πραγματικά, μέσα από το trexeMeOrio
    const r = trexe({ ...s.rythm });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /⚠ ΠΡΟΕΙΔΟΠΟΙΗΣΗ glb-klasi: η εντολή απέτυχε/);
    assert.match(r.stdout, /✓ Έλεγχος εντάξει/);
    assert.match(r.stdout, new RegExp(`montelo_3d_0\\.glb .* sha256 ${sha(readFileSync(join(s.m, 'montelo_3d_0.glb'))).slice(0, 12)}`));
    const x = trexe(null);
    assert.equal(x.status, 0, x.stderr);
    assert.doesNotMatch(x.stdout, /glb-klasi/);
    assert.match(x.stdout, /✓ Έλεγχος εντάξει/);
  });
});
