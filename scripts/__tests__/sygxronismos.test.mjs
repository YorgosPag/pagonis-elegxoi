// Δοκιμές του αυτόματου ανεβάσματος (ΣΥΜΠ-07 σημ. 3): ολόκληρο το sygxronismos.mjs ως διεργασία, σε αντίγραφο του
// repository σε προσωρινό φάκελο, με ΨΕΥΤΙΚΟ firebase στο PATH. Καμία σύνδεση, κανένα αρχείο του πραγματικού έργου.
// Οι χρόνοι μικραίνουν ΜΟΝΟ στο αντίγραφο· οι πραγματικοί ελέγχονται στο πρώτο τεστ.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { kleidiFyllou } from '../../public/fyllo_vasis.js';

import { ORIO_FIREBASE_MS } from '../koina.mjs';
import { trexeMeOrio } from '../me_orio.mjs';
import { aerismos, fotismos } from './fos_aeras_pseytika.mjs';
import { stisimoGlb } from './glb_pseytiko.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const PIGI = readFileSync(join(REPO, 'scripts/sygxronismos.mjs'), 'utf8');
const VIV = 'elegxoi3d_three-0.170.0.js';
const sha = b => createHash('sha256').update(b).digest('hex');
const XRONOI = { HSYXIA_MS: '1_000', ANAMONI_MS: '2_500', BIMA_MS: '100' };   // στο αντίγραφο

const PSEYTIKO = `import { spawn } from 'node:child_process';
import { appendFileSync, copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const D = process.env.PSEYTIKO, [entoli, diadromi, arxeio] = process.argv.slice(2);
appendFileSync(join(D, 'kliseis.txt'), entoli + ' ' + (entoli === 'deploy' ? '' : diadromi) + (process.argv.includes('--shallow') ? ' --shallow' : '') + '\\n');
if (existsSync(join(D, 'kollimeno_' + entoli.replace(':', '_')))) {            // κολλάει για πάντα, και έχει ανοίξει κι άλλη διεργασία
  const p = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
  writeFileSync(join(D, 'pids.json'), JSON.stringify([process.pid, p.pid]));
  await new Promise(() => setInterval(() => {}, 1000));
}
if (existsSync(join(D, 'xalasmeno'))) { console.error('Error: network timeout'); process.exit(1); }
const vasi = join(D, 'vasi' + String(diadromi).replaceAll('/', '_') + '.json');
if (entoli === 'database:set') copyFileSync(arxeio, vasi);
if (entoli === 'database:update') {
  const o = existsSync(vasi) ? JSON.parse(readFileSync(vasi, 'utf8')) : {}, nea = JSON.parse(readFileSync(arxeio, 'utf8'));
  for (const [k, v] of Object.entries(nea)) {
    const [pano, kato] = k.split('/');
    if (!kato || !diadromi.startsWith('/dedomena3d/')) o[k] = v;               // «orofoi/1»: μέσα στο orofoi, όπως η αληθινή βάση
    else { o[pano] = { ...o[pano], [kato]: v }; if (v === null) delete o[pano][kato]; }
  }
  writeFileSync(vasi, JSON.stringify(Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null))));
}
if (entoli === 'database:get') {
  const kato = process.argv[process.argv.indexOf('--output') + 1], paidi = String(diadromi).split('/').at(-1), pano = vasi.slice(0, -(paidi.length + 6));   // «_<παιδί>.json»
  if (existsSync(vasi)) copyFileSync(vasi, kato);                              // αλλιώς παιδί μιας εγγραφής, ή null
  else writeFileSync(kato, JSON.stringify(existsSync(pano + '.json') ? JSON.parse(readFileSync(pano + '.json', 'utf8'))[paidi] ?? null : null));
}
`;

// ΣΥΓΧ-ΕΠΑΛ-01: ψεύτικη επαλήθευση της ζωντανής σελίδας· «zontani_diaforetiki» στον φάκελο = η σελίδα διαφέρει
const PSEYTIKI_EPALITHEFSI = `import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const D = process.env.PSEYTIKO;
appendFileSync(join(D, 'epalithefseis.txt'), 'x\\n');
if (existsSync(join(D, 'zontani_diaforetiki'))) { console.error('✗ index.html: η ζωντανή σελίδα διαφέρει'); process.exit(1); }
console.log('✓ ίδια με το public/: index.html');
`;
const epalithefseis = t => (existsSync(t.p('epalithefseis.txt')) ? readFileSync(t.p('epalithefseis.txt'), 'utf8').trim().split('\n').length : 0);

const fakeloi = [];
const zei = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
const pidsKollimenou = R => { try { return JSON.parse(readFileSync(join(R, 'pids.json'), 'utf8')); } catch { return []; } };
// Κ-102: το τεστ κλείνει ό,τι άνοιξε ΚΑΙ όταν αποτύχει (το κολλημένο ψεύτικο firebase)
afterEach(() => {
  for (const f of fakeloi.splice(0)) {
    for (const x of pidsKollimenou(f).filter(zei)) process.kill(x, 'SIGKILL');
    rmSync(f, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});

function stisimo(xronoi = {}) {
  const R = mkdtempSync(join(tmpdir(), 'sygx-'));
  fakeloi.push(R);
  const p = (...a) => join(R, ...a);
  for (const f of ['scripts', 'public', 'ergo', '3d', 'bin']) mkdirSync(p(f));
  for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) copyFileSync(join(REPO, 'scripts', a), p('scripts', a));
  copyFileSync(join(REPO, 'public/arxeia.js'), p('public/arxeia.js'));
  for (const a of ['fyllo_vasis.js', 'sxedia-koina.js', 'leptomereies-koina.js', 'montela_piges.js', 'gz_vasis.js', 'ylika_sxima.js']) copyFileSync(join(REPO, 'public', a), p('public', a));   // το σχήμα του sxedia.mjs, κλειδιά του montela.mjs
  mkdirSync(p('public', 'v3'));
  copyFileSync(join(REPO, 'public/v3/kodikos_akinitou.js'), p('public/v3/kodikos_akinitou.js'));   // το arxeia.js το ξαναεξάγει
  for (const a of ['fos_aeras.js', 'idio_ktirio.js', 'syndesmos_stoixeiou.js', 'kleidia_montelou.js', 'xromata_opseon_sxima.js']) copyFileSync(join(REPO, 'public/v3', a), p('public/v3', a));   // ο έλεγχος των μελετών χώρων του montela.mjs
  copyFileSync(join(REPO, 'firebase.json'), p('firebase.json'));
  let s = PIGI;
  for (const [k, v] of Object.entries({ ...XRONOI, ...xronoi })) {
    const re = new RegExp(`^const ${k} = [^;]+;`, 'm');
    assert.match(s, re);
    s = s.replace(re, `const ${k} = ${v};`);
  }
  writeFileSync(p('scripts/sygxronismos.mjs'), s);
  writeFileSync(p('scripts/viewer.mjs'), "console.log('✓ ψεύτικη σελίδα');\n");
  writeFileSync(p('scripts/epalithefsi_selidas.mjs'), PSEYTIKI_EPALITHEFSI);   // ΣΥΓΧ-ΕΠΑΛ-01: καμία σύνδεση
  writeFileSync(p('config.json'), JSON.stringify({ selida: 'dokimi', erga: { dokimi: { fakelos: p('ergo'), montela: p('3d') } } }));
  writeFileSync(p('bin/firebase.mjs'), PSEYTIKO);
  writeFileSync(p('bin/firebase.cmd'), `@"${process.execPath}" "%~dp0firebase.mjs" %*\r\n`);
  writeFileSync(p('bin/firebase'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/firebase.mjs" "$@"\n`);
  chmodSync(p('bin/firebase'), 0o755);
  writeFileSync(p('public', VIV), 'lib'); writeFileSync(p('3d', VIV), 'lib');
  writeFileSync(p('ergo/ΕΛΕΓΧΟΙ.html'), '<html>');

  const t = {
    R, p,
    dedomena(n) {
      writeFileSync(p('ergo/ergo.js'), `ELEGXOI.ergo(${JSON.stringify({ id: 'dokimi', n, arxeia: ['katopsi.js'] })});`);
      writeFileSync(p('ergo/katopsi.js'), `ELEGXOI.katopsi(${JSON.stringify({ n })});`);
    },
    montelo(n) {
      writeFileSync(p('3d/montelo_3d_0.glb'), `glb${n}`);
      writeFileSync(p('3d/montelo_3d_index.json'), JSON.stringify({ orofoi: [{ id: '0', sha256: sha(`glb${n}`) }] }));
    },
    /** Όλα τα αρχεία «παλιά» (πέρασε η ησυχία). */
    palia(lepta = 10) {
      const tora = Date.now() / 1000 - lepta * 60;
      for (const f of ['ergo', '3d', 'public', 'public/v3']) for (const a of readdirSync(p(f))) utimesSync(p(f, a), tora, tora);
    },
    env: { ...process.env, PSEYTIKO: R, PAGONIS_CONFIG: undefined },   // ADR-0012: ποτέ οι αληθινές ρυθμίσεις
    gyros(...orismata) {
      const r = spawnSync(process.execPath, [p('scripts/sygxronismos.mjs'), ...orismata], { env: t.env, encoding: 'utf8' });
      return { kodikos: r.status, exodos: r.stdout + r.stderr };
    },
    gyrosAsync() {
      const c = spawn(process.execPath, [p('scripts/sygxronismos.mjs')], { env: t.env });
      let exodos = '';
      c.stdout.on('data', x => { exodos += x; }); c.stderr.on('data', x => { exodos += x; });
      return new Promise(r => c.on('close', kodikos => r({ kodikos, exodos })));
    },
    /** Οι κλήσεις του ψεύτικου firebase από την προηγούμενη φορά. */
    kliseis() {
      const f = p('kliseis.txt');
      if (!existsSync(f)) return [];
      const k = readFileSync(f, 'utf8').trim().split('\n');
      rmSync(f);
      return miaMontelou(k.map(x => x.trim()));
    },
    k: () => JSON.parse(readFileSync(p('.katastasi/dokimi.json'), 'utf8')),
    allaxeK(o) { writeFileSync(p('.katastasi/dokimi.json'), JSON.stringify({ ...t.k(), ...o })); },
    anafora: () => readFileSync(p('ergo/_ANEVASMA_KATASTASI.txt'), 'utf8'),
    istoriko: () => (existsSync(p('.katastasi/istoriko.log')) ? readFileSync(p('.katastasi/istoriko.log'), 'utf8').trim().split('\n') : []),
  };
  // PATH: στα Windows το κλειδί του process.env μπορεί να είναι «Path»
  const kPath = Object.keys(t.env).find(x => x.toUpperCase() === 'PATH');
  t.env[kPath] = p('bin') + delimiter + t.env[kPath];
  t.dedomena(1); t.montelo(1);
  return t;
}

/** Στήσιμο με την 1η έκδοση ήδη ανεβασμένη. */
function anevasmeno(xronoi) {
  const t = stisimo(xronoi);
  t.palia();
  const r = t.gyros();
  assert.equal(r.kodikos, 0, r.exodos);
  assert.ok(t.kliseis().includes('deploy'));
  return t;
}
const DED = ['database:set /erga/dokimi', 'database:get /erga/dokimi'];
test('ο γύρος σβήνει τους προσωρινούς φακέλους που άφησε ανέβασμα που κόπηκε, και το γράφει μία φορά', () => {
  const t = anevasmeno(), temp = t.p('temp'), nekri = spawnSync(process.execPath, ['-e', '0']).pid;
  for (const [pid, lepta] of [[nekri, 60], [nekri, 1], [process.pid, 60]]) {
    const f = join(temp, `elegxoi-${pid}-aaaa${lepta < 10 ? 'n' : 'p'}a`), ora = Date.now() / 1000 - lepta * 60;
    mkdirSync(f, { recursive: true }); utimesSync(f, ora, ora);
  }
  Object.assign(t.env, { TMPDIR: temp, TEMP: temp, TMP: temp });
  for (let i = 0; i < 2; i++) { const r = t.gyros(); assert.equal(r.kodikos, 0, r.exodos); }
  assert.deepEqual(readdirSync(temp).sort(), [`elegxoi-${nekri}-aaaana`, `elegxoi-${process.pid}-aaaapa`].sort());
  assert.equal(t.istoriko().filter(x => x.includes('Προσωρινοί φάκελοι')).length, 1);
});

/** Οι κλήσεις του sxedia.mjs: ευρετήριο και κλειδιά, τα φύλλα με ανάγνωση πίσω, ξανά ευρετήριο και κλειδιά, το νέο ευρετήριο, διαγραφές (ADR-0040). */
const sxediaKliseis = (svg = [], { svinei = false } = {}) => {
  const S = '/sxedia/dokimi', IX = `database:get ${S}/index`, KL = `database:get ${S} --shallow`, GR = `database:update ${S}`;
  return [IX, KL, ...(svg.length ? [GR, ...svg.map(x => `database:get ${S}/${kleidiFyllou(sha(x))}`), IX, KL] : []), GR, IX, ...(svinei ? [GR, KL] : [])];
};
/** Το ανέβασμα έτρεξε, αλλά κάθε αρχείο είναι ίδιο με της βάσης: διαβάζεται μόνο ο χάρτης (ADR-0042). */
const IDIO_MON = ['database:get /montela/dokimi/xartis'];
const MON = ['ανέβασμα και έλεγχος /montela/dokimi'];
/** Οι κλήσεις ενός ολόκληρου ανεβάσματος μοντέλου ως μία: χάρτης, παρτίδες, νέος χάρτης και ανάγνωσή του (diafora_montelou.test.mjs). */
function miaMontelou(kliseis) {
  const o = kliseis.map(x => (x.startsWith('database:set /montela/dokimi/m/') ? 'S' : x.startsWith('database:get /montela/dokimi/m/') ? 'G' : { 'database:get /montela/dokimi/xartis': 'x', 'database:get /montela/dokimi/m --shallow': 'l', 'database:update /montela/dokimi': 'u' }[x] ?? '.')).join('');
  const r = [];
  for (let i = 0; i < kliseis.length;) { const m = /^xl(SG)*ux/.exec(o.slice(i)); r.push(m ? MON[0] : kliseis[i]); i += m ? m[0].length : 1; }
  return r;
}
/** Το κείμενο ενός κλειδιού του μοντέλου στην ψεύτικη βάση, μέσα από τον χάρτη· undefined όταν λείπει. */
function kleidiMontelou(t, k) {
  const x = JSON.parse(JSON.parse(readFileSync(t.p('vasi_montela_dokimi.json'), 'utf8')).xartis).kleidia[k];
  if (!x) return undefined;
  const [partida, id] = x.p.split('/'), d = JSON.parse(JSON.parse(readFileSync(t.p(`vasi_montela_dokimi_m_${partida}.json`), 'utf8'))[id]), b = gunzipSync(Buffer.from(d.gz, 'base64'));
  return JSON.stringify({ sha: d.sha, ...(d.json ? { json: b.toString() } : { b64: b.toString('base64') }) });
}

/** Οι διεργασίες του κολλημένου firebase έκλεισαν; (έως 5'' για το λειτουργικό) */
async function ekleisan(t) {
  const pids = pidsKollimenou(t.R);
  assert.equal(pids.length, 2);
  for (let i = 0; i < 50 && pids.some(zei); i++) await new Promise(r => setTimeout(r, 100));
  assert.deepEqual(pids.filter(zei), [], 'έμειναν ανοιχτές διεργασίες');
}

describe('Κ-102: όριο χρόνου, και στη λήξη κλείνει ΟΛΟ το δέντρο', () => {
  test('τα όρια: ο γύρος τελειώνει πριν η κλειδαριά θεωρηθεί κολλημένη · καμία ωμή κλήση spawnSync στο ανέβασμα', () => {
    const timi = o => Function(`return ${new RegExp(`^const ${o} = ([^;]+);`, 'm').exec(PIGI)[1]}`)();
    // + 30'' δίχτυ του φύλακα + 45'' περιθώριο
    assert.ok(timi('ORIO_GYROU_MS') + 75_000 < timi('KLEIDARIA_MS'));
    assert.ok(timi('ORIO_SCRIPT_MS') > ORIO_FIREBASE_MS, 'το script προλαβαίνει να πει ποια κλήση κόλλησε');
    for (const a of ['sygxronismos.mjs', 'koina.mjs']) assert.doesNotMatch(readFileSync(join(REPO, 'scripts', a), 'utf8'), /spawnSync\(/, a);
  });

  test('κολλημένο ανέβασμα δεδομένων → σφάλμα στο αρχείο κατάστασης, ελεύθερη κλειδαριά, καμία διεργασία ανοιχτή', async () => {
    const t = anevasmeno({ ORIO_SCRIPT_MS: '6_000' });
    t.dedomena(2); t.palia();
    writeFileSync(t.p('kollimeno_database_set'), '');
    const r = t.gyros();
    assert.equal(r.kodikos, 1, r.exodos);
    assert.match(t.anafora(), /ΣΦΑΛΜΑ .*anevasma\.mjs: ξεπέρασε το όριο χρόνου \(6''\) · ΛΗΞΗ ΧΡΟΝΟΥ: δεν τελείωσε σε 6''· έκλεισε μαζί με ό,τι είχε ανοίξει/);
    assert.ok(!existsSync(t.p('.katastasi/lock')));
    await ekleisan(t);
  });

  describe('σχέδια άδειας: λήξη χρόνου', () => {
    const meSxedia = argo => {
      const t = anevasmeno({ ORIO_SCRIPT_MS: '6_000' }), svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 1"/>';
      mkdirSync(t.p('sx')); writeFileSync(t.p('sx/a.svg'), svg);
      writeFileSync(t.p('sx/sxedia_index.json'), JSON.stringify({ v: 1, sxedia: [{ id: 'k1', eidos: 'katopsi', kodikos: 'Α-1', onoma: 'Κάτοψη', klimaka: '1:50',
        katastasi: 'etoimo', anatheorisi: null, imerominia: '2026-01-01', pigi: 'δοκιμή', nomos: null, arxeio: 'a.svg', sha256: sha(svg), bytes: Buffer.byteLength(svg) }] }));
      const palia = Date.now() / 1000 - 600;
      for (const a of readdirSync(t.p('sx'))) utimesSync(t.p('sx', a), palia, palia);
      const conf = JSON.parse(readFileSync(t.p('config.json'), 'utf8'));
      conf.erga.dokimi.sxedia = t.p('sx');
      writeFileSync(t.p('config.json'), JSON.stringify(conf));
      // το script δεν κλείνει μόνο του όταν ζητηθεί εγγραφή: πριν κάνει οτιδήποτε, ή αφού τα κάνει όλα
      const s = readFileSync(t.p('scripts/sxedia.mjs'), 'utf8'), KL = 'setInterval(() => {}, 1000)', EGGRAFI = '!process.argv[3]';
      writeFileSync(t.p('scripts/sxedia.mjs'), argo === 'telos' ? `${s}\nif (${EGGRAFI}) ${KL};\n` : s.replace(/^if \(process\.argv\[1\] &&/m, `if (${EGGRAFI}) ${KL}; else if (process.argv[1] &&`));
      return t;
    };

    test('ανέβηκαν και επαληθεύτηκαν, αλλά το script άργησε να κλείσει → επιτυχία, χωρίς σφάλμα', () => {
      const t = meSxedia('telos'), r = t.gyros();
      assert.equal(r.kodikos, 0, r.exodos);
      assert.match(r.exodos, /⚠ sxedia\.mjs: ξεπέρασε το όριο χρόνου \(6''\).*αλλά η βάση είναι σωστή\n✓ Επαληθεύτηκαν/);
      assert.match(t.anafora(), /Σφάλμα: κανένα/);
      assert.ok(t.k().sxedia);
      t.kliseis();
      assert.equal(t.gyros().kodikos, 0);
      assert.deepEqual(t.kliseis(), [], 'δεν ξανανεβαίνουν');
    });

    test('δεν ανέβηκαν → σφάλμα «ξεπέρασε το όριο χρόνου», και η επαλήθευση δεν γράφει τίποτα', () => {
      const t = meSxedia('arxi'), r = t.gyros();
      assert.equal(r.kodikos, 1, r.exodos);
      assert.match(t.anafora(), /ΣΦΑΛΜΑ .*sxedia\.mjs: ξεπέρασε το όριο χρόνου \(6''\).*Η βάση δεν είναι ίδια με τα τοπικά αρχεία: ευρετήριο, k1/);
      assert.doesNotMatch(t.anafora(), /ΣΦΑΛΜΑ .*✓/);
      assert.ok(!t.k().sxedia);
      assert.deepEqual(t.kliseis().filter(x => !x.startsWith('database:get')), []);
    });
  });

  test('κολλημένο deploy → το ίδιο, και μένει «εκκρεμεί» για νέα δοκιμή · ο γύρος δεν ξεπερνά το συνολικό του όριο', async () => {
    const t = anevasmeno({ ORIO_GYROU_MS: '10_000' });      // το όριο του deploy είναι 4': εδώ το κόβει ο γύρος
    writeFileSync(t.p('public/arxeio.css'), 'a{}'); t.palia();
    writeFileSync(t.p('kollimeno_deploy'), '');
    writeFileSync(t.p('zontani_diaforetiki'), '');           // ΣΥΓΧ-ΕΠΑΛ-01: η ζωντανή σελίδα ΔΕΝ είναι η νέα
    const arxi = Date.now();
    assert.equal(t.gyros().kodikos, 1);
    assert.ok(Date.now() - arxi < 25_000);
    assert.match(t.anafora(), /ΣΦΑΛΜΑ .*ΛΗΞΗ ΧΡΟΝΟΥ/);
    assert.match(t.anafora(), /επαλήθευση της ζωντανής σελίδας: ✗ index\.html: η ζωντανή σελίδα διαφέρει/);
    assert.equal(t.k().ekkremei_selida, true);
    await ekleisan(t);
  });

  test('ΣΥΓΧ-ΕΠΑΛ-01: λήξη χρόνου του deploy με ζωντανή σελίδα ίδια με το public/ → «✓ ανέβηκαν», χωρίς σφάλμα', async () => {
    const t = anevasmeno({ ORIO_GYROU_MS: '10_000' });
    writeFileSync(t.p('public/arxeio.css'), 'a{}'); t.palia();
    writeFileSync(t.p('kollimeno_deploy'), '');
    const r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.ok(t.istoriko().some(g => /✓ ανέβηκαν \(το firebase άργησε να κλείσει, επαληθεύτηκε από τη ζωντανή σελίδα\)/.test(g)));
    assert.equal(t.k().ekkremei_selida, undefined);
    assert.doesNotMatch(t.anafora(), /ΣΦΑΛΜΑ/);
    await ekleisan(t);                                        // ο φύλακας έκλεισε το κολλημένο firebase, όπως πριν
  });

  test('ΣΥΓΧ-ΕΠΑΛ-01: επιτυχές deploy → τελική επαλήθευση· αν η ζωντανή σελίδα διαφέρει, αποτυχία και «εκκρεμεί»', () => {
    const t = anevasmeno();
    assert.equal(epalithefseis(t), 1);                        // και το πρώτο deploy επαληθεύτηκε
    writeFileSync(t.p('public/arxeio.css'), 'a{}'); t.palia();
    writeFileSync(t.p('zontani_diaforetiki'), '');
    assert.equal(t.gyros().kodikos, 1);
    assert.ok(t.kliseis().includes('deploy'));
    assert.equal(epalithefseis(t), 2);
    assert.match(t.anafora(), /ΣΦΑΛΜΑ .*επαλήθευση της ζωντανής σελίδας/);
    assert.equal(t.k().ekkremei_selida, true);
  });

  test('κανονικό πρόγραμμα: ίδια έξοδος, κωδικός και stderr με το spawnSync', () => {
    const r = trexeMeOrio(process.execPath, ['-e', 'console.log("α β"); console.error("γ"); process.exit(3)'], 20_000, { encoding: 'utf8' });
    assert.deepEqual([r.status, r.stdout.trim(), r.stderr.trim()], [3, 'α β', 'γ']);
    assert.equal(trexeMeOrio('den-yparxei-tetoio', [], 20_000, { encoding: 'utf8' }).status, 1);
  });
});

describe('ΣΥΜΠ-07 σημ. 3: έλεγχος κάθε 1\', ανέβασμα 30\'\' μετά την τελευταία αλλαγή', () => {
  test('οι πραγματικοί χρόνοι: 30\'\' ησυχία, αναμονή μέσα στον γύρο < 1\', ίδια αποτυχία κάθε 10\' · Task Scheduler κάθε 1\'', () => {
    const timi = o => Function(`return ${new RegExp(`^const ${o} = ([^;]+);`, 'm').exec(PIGI)[1]}`)();
    assert.equal(timi('HSYXIA_MS'), 30_000);
    assert.ok(timi('ANAMONI_MS') > timi('HSYXIA_MS') && timi('ANAMONI_MS') < 60_000);
    assert.equal(timi('XANA_MS'), 600_000);
    assert.equal(timi('ORIO_MELLONTOS_MS'), 120_000);
    assert.match(readFileSync(join(REPO, 'scripts/egkatastasi.ps1'), 'utf8'), /RepetitionInterval \(New-TimeSpan -Minutes 1\)/);
  });

  test('τίποτα δεν άλλαξε → καμία κλήση firebase, καμία γραμμή στο ιστορικό', () => {
    const t = anevasmeno();
    const prin = t.istoriko().length;
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), []);
    assert.equal(t.istoriko().length, prin);
  });

  test('μόλις άλλαξε → περιμένει την ησυχία ΜΕΣΑ στον ίδιο γύρο και ανεβάζει· ο χρόνος γράφεται στο ιστορικό', () => {
    const t = anevasmeno();
    t.dedomena(2);
    const arxi = Date.now();
    const r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.ok(Date.now() - arxi >= 900, 'περίμενε την ησυχία');
    assert.deepEqual(t.kliseis(), DED);
    assert.match(t.istoriko().at(-1), /✓ \[dokimi\] ανέβηκαν: δεδομένα \(.*\), \d+'' μετά την τελευταία αλλαγή\./);
    assert.match(t.anafora(), /Τελευταίο επιτυχημένο ανέβασμα: .*\(δεδομένα\)\r\n[\s\S]*Σφάλμα: κανένα/);
  });

  test('τα αρχεία γράφονται συνέχεια → δεν ανεβαίνει τίποτα, κανένα σφάλμα· μόλις ησυχάσουν, ανεβαίνει η τελευταία έκδοση', async () => {
    const t = anevasmeno();
    let n = 2;
    t.dedomena(n);
    const grafei = setInterval(() => t.dedomena(++n), 200);
    let r;
    try { r = await t.gyrosAsync(); } finally { clearInterval(grafei); }
    assert.equal(r.kodikos, 0, r.exodos);
    assert.match(r.exodos, /αλλάζουν ακόμη· επόμενος γύρος σε 1 λεπτό/);
    assert.deepEqual(t.kliseis(), []);
    assert.match(t.anafora(), /Σφάλμα: κανένα/);
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), DED);
    assert.ok(JSON.parse(readFileSync(t.p('vasi_erga_dokimi.json'), 'utf8')).ergo.includes(`"n":${n}`));
  });

  test('ΣΥΓΧ-ΡΟΛΟΙ-01: αρχείο με ώρα στο μέλλον → ανεβαίνει στον ίδιο γύρο, μετά την ησυχία, με μία γραμμή στο ιστορικό', () => {
    const t = anevasmeno(), grammes = () => t.istoriko().filter(x => /ώρα αρχείου στο μέλλον/.test(x));
    const mellon = lepta => { const x = Date.now() / 1000 + lepta * 60; utimesSync(t.p('ergo/katopsi.js'), x, x); };
    t.dedomena(2); t.palia(); mellon(180);
    const arxi = Date.now(), r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.ok(Date.now() - arxi >= 900, 'περίμενε την ησυχία');
    assert.deepEqual(t.kliseis(), DED);
    assert.equal(grammes().length, 1);
    assert.match(grammes()[0], /⚠ \[dokimi\] katopsi\.js: ώρα αρχείου στο μέλλον κατά (3 ώρες|2 ώρες και 59 λεπτά),/);
    assert.match(t.istoriko().at(-1), /✓ \[dokimi\] ανέβηκαν: δεδομένα \(.*\), \d+'' μετά την τελευταία αλλαγή\./, 'όχι αρνητικός χρόνος');

    // η ώρα του είναι ακόμη στο μέλλον: ούτε οι επόμενοι γύροι ούτε νέο ανέβασμα άλλου αρχείου ξαναγράφουν τη γραμμή
    t.gyros(); assert.deepEqual(t.kliseis(), []);
    const ergoJs = readFileSync(t.p('ergo/ergo.js'), 'utf8');
    writeFileSync(t.p('ergo/ergo.js'), ergoJs.replace('"n":2', '"n":3'));
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), DED);
    assert.equal(grammes().length, 1);
  });

  test('ΣΥΓΧ-ΡΟΛΟΙ-01: γύρος που δεν προλαβαίνει την ησυχία → τίποτα δεν ανεβαίνει, και η γραμμή δεν επαναλαμβάνεται', () => {
    const t = anevasmeno({ HSYXIA_MS: '30_000', ANAMONI_MS: '300' });
    t.dedomena(2); t.palia();
    const x = Date.now() / 1000 + 180 * 60; utimesSync(t.p('ergo/katopsi.js'), x, x);
    for (let i = 0; i < 3; i++) assert.match(t.gyros().exodos, /αλλάζουν ακόμη· επόμενος γύρος σε 1 λεπτό/);
    assert.deepEqual(t.kliseis(), []);
    assert.equal(t.istoriko().filter(l => /ώρα αρχείου στο μέλλον/.test(l)).length, 1, 'μία γραμμή, και όταν ο γύρος τα παρατά στην αναμονή');
    assert.notEqual(t.k().dedomena, undefined, 'η υπόλοιπη κατάσταση μένει');
  });

  test('μισογραμμένο ergo.js που διορθώνεται σε λίγο → κανένα σφάλμα πουθενά', async () => {
    const t = anevasmeno({ HSYXIA_MS: '2_000', ANAMONI_MS: '6_000' });
    writeFileSync(t.p('ergo/ergo.js'), 'ELEGXOI.ergo({"id":"dok');
    const g = t.gyrosAsync();
    await new Promise(r => setTimeout(r, 1_000));
    t.dedomena(2);
    const r = await g;
    assert.equal(r.kodikos, 0, r.exodos);
    assert.ok(!t.istoriko().some(x => x.includes('✗')));
    assert.deepEqual(t.kliseis(), DED);
  });

  test('09:49: νέα δεδομένα + μοντέλο 3D που δεν περνά τον έλεγχο → ΔΕΝ ανεβαίνουν ούτε τα δεδομένα· μετά τη διόρθωση ανεβαίνουν όλα', () => {
    const t = anevasmeno();
    t.dedomena(2); t.montelo(2);
    writeFileSync(t.p('3d/montelo_3d_xoroi.glb'), 'x');
    t.palia();
    const r = t.gyros();
    assert.equal(r.kodikos, 1);
    assert.deepEqual(t.kliseis(), [], 'μισή δημοσίευση');
    assert.match(t.anafora(), /ΣΦΑΛΜΑ .*αρχεία που δεν είναι στο montelo_3d_index\.json: montelo_3d_xoroi\.glb/);
    rmSync(t.p('3d/montelo_3d_xoroi.glb'));
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), [...DED, ...MON]);
    assert.match(t.anafora(), /Σφάλμα: κανένα/);
    assert.equal(t.k().apotyxia, undefined);
  });

  test('3D-ΜΕΣΑ-01: GLB χώρων δηλωμένο στο index.xoroi με ίδιο sha256 → ανεβαίνει μαζί με τους ορόφους', () => {
    const t = anevasmeno();
    t.dedomena(2);
    writeFileSync(t.p('3d/montelo_3d_0.glb'), 'glb2');
    writeFileSync(t.p('3d/montelo_3d_xoroi.glb'), 'xoroi2');
    writeFileSync(t.p('3d/montelo_3d_index.json'), JSON.stringify({
      orofoi: [{ id: '0', sha256: sha('glb2') }],
      xoroi: { arxeio: 'montelo_3d_xoroi.glb', bytes: 6, sha256: sha('xoroi2'), orato: false },
    }));
    t.palia();
    const r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), [...DED, ...MON]);
    const vasi = { xoroi: kleidiMontelou(t, 'xoroi') };
    assert.deepEqual(JSON.parse(vasi.xoroi), { sha: sha('xoroi2'), b64: Buffer.from('xoroi2').toString('base64') });
    assert.match(t.anafora(), /Σφάλμα: κανένα/);
  });

  test('ΦΩΣ-ΑΕΡΑΣ-01: νέο fotismos.json / aerismos.json → το μοντέλο ξανανεβαίνει μαζί του· χωρίς αλλαγή, τίποτα· λάθος μελέτη, μένει έξω μόνο αυτή', () => {
    const t = anevasmeno(), vasi = () => ({ fos_aeras: kleidiMontelou(t, 'fos_aeras') });
    const grapse = (a, d) => { writeFileSync(t.p('3d', a), JSON.stringify(d)); t.palia(); };
    grapse('fotismos.json', fotismos());
    let r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), MON);
    assert.match(r.exodos, /fos_aeras .*fotismos, 4 χώροι/);
    assert.equal(JSON.parse(JSON.parse(vasi().fos_aeras).json).meletes.fotismos, '2026-01-31');
    r = t.gyros();
    assert.deepEqual([r.kodikos, t.kliseis()], [0, []], 'χωρίς αλλαγή κανένα ανέβασμα');
    grapse('aerismos.json', aerismos());
    r = t.gyros();
    assert.deepEqual([r.kodikos, t.kliseis()], [0, MON], r.exodos);
    assert.deepEqual(Object.keys(JSON.parse(JSON.parse(vasi().fos_aeras).json).meletes), ['fotismos', 'aerismos']);
    const lathos = aerismos(); lathos.ekdosi_sximatos = 1;
    grapse('aerismos.json', lathos);
    r = t.gyros();
    assert.deepEqual([r.kodikos, t.kliseis()], [0, MON], r.exodos);
    const meletes = () => Object.keys(JSON.parse(JSON.parse(vasi().fos_aeras).json).meletes);
    assert.deepEqual(meletes(), ['fotismos'], 'το 3D και η σωστή μελέτη ανέβηκαν');
    const istoriko = () => t.istoriko().filter(l => /ΠΡΟΕΙΔΟΠΟΙΗΣΗ φωτισμός/.test(l));
    assert.equal(istoriko().length, 1); assert.match(istoriko()[0], /aerismos\.json: .*ekdosi_sximatos 1 αντί για 2.*ΧΩΡΙΣ μελέτη χώρων αερισμού/);
    assert.doesNotMatch(istoriko()[0], /Νέα δοκιμή κάθε/, 'το λάθος είναι στο αρχείο: νέα δοκιμή γίνεται όταν αλλάξει');
    r = t.gyros();
    assert.deepEqual([r.kodikos, t.kliseis()], [0, []], 'χωρίς αλλαγή κανένα νέο ανέβασμα');
    t.dedomena(7); t.palia(); r = t.gyros();
    assert.deepEqual([r.kodikos, t.kliseis()], [0, DED], 'τα υπόλοιπα του έργου ανεβαίνουν κανονικά');
    grapse('aerismos.json', aerismos()); r = t.gyros();
    assert.deepEqual([r.kodikos, meletes()], [0, ['fotismos', 'aerismos']]); assert.match(r.exodos, /καμία μελέτη χώρων δεν μένει πια έξω/);
    // Διαγραφή: όλα τα αρχεία είναι 10' παλιά, και η ώρα του φακέλου δεν λέει τίποτα. Στο FAT32 δεν αλλάζει όταν σβήνεται αρχείο,
    // και ώρα στο μέλλον (άλλος υπολογιστής με λάθος ρολόι) δεν κρατά έξω το ανέβασμα. Και τις δύο φορές περιμένει την ησυχία.
    for (const lepta of [-600, 180]) {
      grapse('aerismos.json', aerismos()); t.gyros(); assert.deepEqual(meletes(), ['fotismos', 'aerismos']);
      rmSync(t.p('3d', 'aerismos.json')); t.palia();
      const ora = Date.now() / 1000 + lepta * 60; utimesSync(t.p('3d'), ora, ora);
      r = t.gyros();
      assert.deepEqual([r.kodikos, meletes()], [0, ['fotismos']], `ώρα φακέλου ${lepta}': ${r.exodos}`); assert.match(r.exodos, /aerismos\.json: δεν υπάρχει πια/);
      const deyt = Number(/ανέβηκαν: .* (\d+)'' μετά την τελευταία αλλαγή/.exec(t.istoriko().findLast(l => /ανέβηκαν/.test(l)))?.[1]);
      assert.ok(deyt >= 1 && deyt < 300, `ώρα φακέλου ${lepta}': η διαγραφή μέτρησε ως αλλαγή: ${deyt}''`);
    }
  });

  test('σχέδια άδειας: νέο "sxedia" → ανεβαίνουν μία φορά· άκυρο SVG σταματά και τα δεδομένα· χωρίς "sxedia" δεν σβήνεται τίποτα', () => {
    const t = anevasmeno();
    const IX = 'database:get /sxedia/dokimi/index';   // IX: τι θα χανόταν από τα ζωντανά
    const conf = JSON.parse(readFileSync(t.p('config.json'), 'utf8'));
    const rythmisi = sxedia => writeFileSync(t.p('config.json'), JSON.stringify({ ...conf, erga: { dokimi: { ...conf.erga.dokimi, sxedia } } }));
    const sxedio = (svg, mera) => {
      writeFileSync(t.p('sx/a.svg'), svg);
      writeFileSync(t.p('sx/sxedia_index.json'), JSON.stringify({ v: 1, sxedia: [{ id: 'k1', eidos: 'katopsi', kodikos: 'Α-1', onoma: 'Κάτοψη', klimaka: '1:50',
        katastasi: 'etoimo', anatheorisi: null, imerominia: mera, pigi: 'δοκιμή', nomos: null, arxeio: 'a.svg', sha256: sha(svg), bytes: Buffer.byteLength(svg) }] }));
      const palia = Date.now() / 1000 - 600;
      for (const a of readdirSync(t.p('sx'))) utimesSync(t.p('sx', a), palia, palia);
    };
    const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 1"/>';
    mkdirSync(t.p('sx')); sxedio(SVG, '2026-01-01'); rythmisi(t.p('sx'));
    let r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), [IX, ...sxediaKliseis([SVG])], 'μόνο τα σχέδια, με τον έλεγχο της βάσης πριν από κάθε εγγραφή');
    assert.equal(JSON.parse(readFileSync(t.p('vasi_sxedia_dokimi.json'), 'utf8'))[kleidiFyllou(sha(SVG))].sha, sha(SVG));
    assert.match(t.anafora(), /Αποτύπωμα σχεδίων άδειας: [0-9a-f]{16}/);
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), [], 'ίδια αρχεία: τίποτα');

    t.dedomena(2); t.palia(); sxedio(SVG.replace('/>', '><script/></svg>'), '2026-01-02');
    assert.equal(t.gyros().kodikos, 1);
    assert.deepEqual(t.kliseis(), [], 'μισή δημοσίευση');
    assert.match(t.anafora(), /ΣΦΑΛΜΑ .*a\.svg: περιέχει script/);
    sxedio(SVG, '2026-01-03');
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), [IX, ...DED, ...sxediaKliseis()], 'ίδιο φύλλο: μόνο το ευρετήριο');

    rythmisi(undefined);
    r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), []);
  });

  test('πολλά σχέδια: σταματά πριν από το όριο, «συνεχίζεται», ο επόμενος γύρος πιάνει αμέσως· το ευρετήριο τελευταίο, η σελίδα περιμένει', () => {
    const t = anevasmeno(), svg = i => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 ${i}"/>`, VASI = t.p('vasi_sxedia_dokimi.json');
    const allaxe = (a, palio, neo) => { const s = readFileSync(t.p('scripts', a), 'utf8'); assert.match(s, palio); writeFileSync(t.p('scripts', a), s.replace(palio, neo)); };
    allaxe('sxedia.mjs', /^export const ORIO_PARTIDAS = [^;]+;/m, 'export const ORIO_PARTIDAS = 1;');       // ένα φύλλο η παρτίδα
    const perithorio = x => allaxe('synexeia.mjs', /^const PERITHORIO = [^;]+;/m, `const PERITHORIO = ${x};`);
    perithorio(1);                                                                                           // κανένας χρόνος για δεύτερη
    const vale = ids => {
      rmSync(t.p('sx'), { recursive: true, force: true }); mkdirSync(t.p('sx'));
      for (const i of ids) writeFileSync(t.p(`sx/${i}.svg`), svg(i));
      writeFileSync(t.p('sx/sxedia_index.json'), JSON.stringify({ v: 1, sxedia: ids.map(i => ({ id: `k${i}`, eidos: 'katopsi', kodikos: `Α-${i}`, onoma: 'Κάτοψη', klimaka: '1:50',
        katastasi: 'etoimo', anatheorisi: null, imerominia: '2026-01-01', pigi: 'δοκιμή', nomos: null, arxeio: `${i}.svg`, sha256: sha(svg(i)), bytes: Buffer.byteLength(svg(i)) })) }));
      const palia = Date.now() / 1000 - 600;
      for (const a of readdirSync(t.p('sx'))) utimesSync(t.p('sx', a), palia, palia);
    };
    const conf = JSON.parse(readFileSync(t.p('config.json'), 'utf8'));
    conf.erga.dokimi.sxedia = t.p('sx');
    writeFileSync(t.p('config.json'), JSON.stringify(conf));
    const vasi = () => JSON.parse(readFileSync(VASI, 'utf8')), kleidia = ids => ids.map(i => kleidiFyllou(sha(svg(i)))).sort();
    const palio = { sha: 'x', json: JSON.stringify({ v: 1, sxedia: [] }) };
    writeFileSync(VASI, JSON.stringify({ index: palio, palio: { sha: 'y', svg: 'z' } }));
    vale([1, 2, 3]); t.dedomena(2); t.palia();
    writeFileSync(t.p('public/neo.js'), '1'); t.palia();                                                    // και η σελίδα άλλαξε

    const proodos = ['1 από 3 παρτίδες', '1 από 2 παρτίδες', '1 από 1 παρτίδες, μένει το ευρετήριο'];
    for (const [i, p] of proodos.entries()) {
      const r = t.gyros(), k = t.kliseis();
      assert.equal(r.kodikos, 0, r.exodos);
      assert.ok(t.istoriko().at(-1).includes(`… [dokimi] ${i ? '' : 'ανέβηκαν: δεδομένα · '}σχέδια άδειας, συνεχίζεται, ${p}. Συνεχίζει μόνο του`), t.istoriko().at(-1));
      assert.match(t.anafora(), new RegExp(`Σε εξέλιξη: σχέδια άδειας, συνεχίζεται, ${p}\\r\\nΣφάλμα: κανένα`));
      assert.deepEqual([vasi().index, Object.keys(vasi()).length, t.k().sxedia ?? null, t.k().apotyxia ?? null], [palio, 3 + i, null, null], 'παλιό ευρετήριο ολόκληρο, κανένα σβήσιμο');
      assert.deepEqual([k.filter(x => x === 'database:update /sxedia/dokimi').length, k.includes('deploy'), k.includes(DED[0])], [1, false, !i]);
    }
    const r = t.gyros();                                                                                     // δεν έμειναν φύλλα: τελειώνει, όσος χρόνος κι αν μένει
    assert.equal(r.kodikos, 0, r.exodos);
    assert.match(t.istoriko().at(-1), /✓ \[dokimi\] ανέβηκαν: σχέδια άδειας \+ σελίδα/);
    assert.deepEqual(Object.keys(vasi()).sort(), [...kleidia([1, 2, 3]), 'index'].sort());
    assert.equal(JSON.parse(vasi().index.json).sxedia.length, 3);
    assert.deepEqual([t.k().synexizetai, /Σε εξέλιξη/.test(t.anafora()), t.istoriko().some(g => g.includes('✗'))], [undefined, false, false]);
    t.kliseis();
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), []);

    // πραγματική αποτυχία στη μέση: σφάλμα όπως πριν, με τα 10'
    vale([1, 2, 3, 4, 5]);
    assert.equal(t.gyros().kodikos, 0);
    writeFileSync(t.p('xalasmeno'), '');
    assert.equal(t.gyros().kodikos, 1);
    assert.deepEqual([t.k().synexizetai, /ΣΦΑΛΜΑ/.test(t.anafora()), /Σε εξέλιξη/.test(t.anafora())], [undefined, true, false]);
    rmSync(t.p('xalasmeno')); t.kliseis();
    t.gyros();
    assert.deepEqual(t.kliseis(), [], 'ίδια αρχεία μετά από αποτυχία: περιμένει');
    // με κανονικό περιθώριο τελειώνει σε έναν γύρο
    perithorio(0.05);
    const x = t.gyros('--tora');
    assert.equal(x.kodikos, 0, x.exodos);
    assert.deepEqual(Object.keys(vasi()).sort(), [...kleidia([1, 2, 3, 4, 5]), 'index'].sort());
  });

  test('δεδομένα 3D: μαζί με το μοντέλο και πριν από τη σελίδα· από άλλο IFC δεν ανεβαίνει κανένα· χωρίς "dedomena3d" τίποτα', () => {
    const t = anevasmeno(), D3 = '/dedomena3d/dokimi', IFC = n => String(n).repeat(64);
    const NEO = [`database:get ${D3}/index`, `database:get ${D3} --shallow`, `database:get ${D3}/orofoi --shallow`, `database:update ${D3}`, `database:get ${D3}`];
    const vasi = () => JSON.parse(readFileSync(t.p('vasi_dedomena3d_dokimi.json'), 'utf8'));
    const palia = () => { t.palia(); const ora = Date.now() / 1000 - 600; for (const a of readdirSync(t.p('d3'))) utimesSync(t.p('d3', a), ora, ora); };
    const conf = JSON.parse(readFileSync(t.p('config.json'), 'utf8'));
    const rythmisi = dedomena3d => writeFileSync(t.p('config.json'), JSON.stringify({ ...conf, erga: { dokimi: { ...conf.erga.dokimi, dedomena3d } } }));
    const montelo = (n, ifc) => { t.montelo(n); const p = t.p('3d/montelo_3d_index.json'); writeFileSync(p, JSON.stringify({ ...JSON.parse(readFileSync(p, 'utf8')), pigi_ifc: { sha256: ifc } })); };
    const dedomena = (n, ifc, orofoi) => {
      rmSync(t.p('d3'), { recursive: true, force: true }); mkdirSync(t.p('d3'));
      const o = orofoi.map(id => [id, JSON.stringify({ id, n })]);
      for (const [id, x] of o) writeFileSync(t.p(`d3/dedomena_3d_${id}.json`), x);
      writeFileSync(t.p('d3/dedomena_3d_index.json'), JSON.stringify({ pigi_ifc: { sha256: ifc }, orofoi: o.map(([id, x]) => ({ id, sha256: sha(x) })) }));
    };
    // νέο μοντέλο και δεδομένα, μαζί με αλλαγή στη σελίδα
    montelo(2, IFC(2)); dedomena(2, IFC(2), ['-1', '0', 'xo']); writeFileSync(t.p('d3/ids_apotelesma.json'), JSON.stringify({ ekdosi_sxhmatos: 1, stoixeia: {} }));
    writeFileSync(t.p('public/nea.js'), '1'); palia(); rythmisi(t.p('d3'));
    let r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), [...MON, ...NEO, 'deploy']);
    assert.deepEqual([Object.keys(vasi()).sort(), Object.keys(vasi().orofoi).sort()], [['ids', 'index', 'orofoi'], ['-1', '0', 'xo']]);
    assert.match(t.anafora(), /Αποτύπωμα δεδομένων 3D: [0-9a-f]{16}/);
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), [], 'ίδια αρχεία: τίποτα');

    // νέο μοντέλο με δεδομένα του προηγούμενου IFC: τίποτα, ούτε τα δεδομένα των ελέγχων
    montelo(3, IFC(3)); t.dedomena(3); palia();
    assert.equal(t.gyros().kodikos, 1);
    assert.deepEqual(t.kliseis(), []);
    assert.match(t.anafora(), /ΣΦΑΛΜΑ .*από άλλο IFC \(333333333333 και 222222222222\)\. Δεν ανεβαίνει ούτε το μοντέλο 3D ούτε τα δεδομένα του/);
    // ήρθαν και τα δικά του: χωρίς τον όροφο «-1» και χωρίς έλεγχο IDS, που φεύγουν και από τη βάση
    dedomena(3, IFC(3), ['0', 'xo']); palia();
    r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), [...DED, ...MON, ...NEO]);
    assert.deepEqual([Object.keys(vasi()).sort(), Object.keys(vasi().orofoi).sort()], [['index', 'orofoi'], ['0', 'xo']]);
    assert.equal(t.istoriko().filter(x => /\[dokimi\] ⚠ ο έλεγχος IDS σβήστηκε/.test(x)).length, 1, 'δική του γραμμή στο ιστορικό');

    // χαμένη κατάσταση: η βάση έχει ήδη τα ίδια, δεν ξαναγράφεται τίποτα
    t.allaxeK({ dedomena3d: null });
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), [`database:get ${D3}/index`, `database:get ${D3}`]);

    rythmisi(undefined); montelo(4, null); palia();
    r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), MON, 'χωρίς το κλειδί: όπως πριν, και τίποτα δεν σβήνεται');
  });

  test('δεδομένα 3D: λήξη χρόνου μετά την εγγραφή → κρίνει η επαλήθευση της βάσης, όπως στα σχέδια άδειας', () => {
    const t = anevasmeno({ ORIO_SCRIPT_MS: '6_000' }), IFC = 'a'.repeat(64), ora = Date.now() / 1000 - 600;
    mkdirSync(t.p('d3')); writeFileSync(t.p('d3/dedomena_3d_0.json'), '{}');
    writeFileSync(t.p('d3/dedomena_3d_index.json'), JSON.stringify({ pigi_ifc: { sha256: IFC }, orofoi: [{ id: '0', sha256: sha('{}') }] }));
    for (const a of readdirSync(t.p('d3'))) utimesSync(t.p('d3', a), ora, ora);
    const conf = JSON.parse(readFileSync(t.p('config.json'), 'utf8')), ix = t.p('3d/montelo_3d_index.json');
    writeFileSync(ix, JSON.stringify({ ...JSON.parse(readFileSync(ix, 'utf8')), pigi_ifc: { sha256: IFC } })); t.palia();
    conf.erga.dokimi.dedomena3d = t.p('d3'); writeFileSync(t.p('config.json'), JSON.stringify(conf));
    const s = t.p('scripts/dedomena3d.mjs');
    writeFileSync(s, `${readFileSync(s, 'utf8')}\nif (process.argv[1].endsWith('dedomena3d.mjs') && !process.argv[3]) setInterval(() => {}, 1000);\n`);
    const r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.match(r.exodos, /⚠ dedomena3d\.mjs: ξεπέρασε το όριο χρόνου \(6''\).*αλλά η βάση είναι σωστή\n✓ Επαληθεύτηκαν τα δεδομένα 3D/);
    assert.ok(t.k().dedomena3d);
  });

  test('λεπτομέρειες: εγκεκριμένο C01 → νέο C02 χωρίς έγκριση: ανεβαίνουν και τα δεδομένα και το φύλλο, και το γράφει· φύλλο που λείπει τα σταματά όλα', () => {
    const t = anevasmeno();
    const IX = 'database:get /sxedia/dokimi/index';
    const conf = JSON.parse(readFileSync(t.p('config.json'), 'utf8'));
    conf.erga.dokimi.sxedia = t.p('sx');
    writeFileSync(t.p('config.json'), JSON.stringify(conf));
    mkdirSync(t.p('sx'));
    const fyllo = (anatheorisi, x, egkrisi) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><path d="M0 0h${x}"/></svg>`, s = sha(svg), montela = [{ ktirio: 'Α', arxeio: 'a.ifc', sha256: 'a'.repeat(64) }];
      return { svg, eggrafi: { id: 'd1', eidos: 'leptomereia', kodikos: 'Λ-1', onoma: 'Δοκιμή', klimaka: '1:10', katastasi: 'etoimo', anatheorisi, imerominia: '2026-01-31',
        pigi: 'δοκιμή', nomos: null, arxeio: 'd.svg', sha256: s, bytes: Buffer.byteLength(svg), kataskevi: { synergeia: ['ktistes'], katigoria: 'toixoi', ktiria: ['Α'], orofoi: [],
          thesi: 'δοκιμή', montela, apotypoma: s,
          egkrisi: egkrisi ? { onoma: 'Δοκιμή', imerominia: '2026-02-01', montela, apotypoma: s, kodikos: 'Λ-1', anatheorisi, ktiria: ['Α'], orofoi: [], thesi: 'δοκιμή', klimaka: '1:10' } : null } } };
    };
    const grapse = f => {
      if (f) writeFileSync(t.p('sx/d.svg'), f.svg);
      writeFileSync(t.p('sx/sxedia_index.json'), JSON.stringify({ v: 1, sxedia: f ? [f.eggrafi] : [] }));
      const palia = Date.now() / 1000 - 600;
      for (const a of readdirSync(t.p('sx'))) utimesSync(t.p('sx', a), palia, palia);
    };
    const zontano = () => JSON.parse(JSON.parse(readFileSync(t.p('vasi_sxedia_dokimi.json'), 'utf8')).index.json).sxedia[0];
    grapse(fyllo('C01', 1, true));
    let r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.ok(zontano().kataskevi.egkrisi, 'το C01 ανέβηκε εγκεκριμένο');
    t.kliseis();

    t.dedomena(2); t.palia(); grapse(fyllo('C02', 2, false));
    r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), [IX, ...DED, ...sxediaKliseis([fyllo('C02', 2, false).svg], { svinei: true })]);
    assert.deepEqual([zontano().anatheorisi, zontano().kataskevi.egkrisi], ['C02', null]);
    assert.match(r.exodos, /Λ-1 «Δοκιμή»: C01 εγκεκριμένο → C02 «ΠΡΟΣ ΕΓΚΡΙΣΗ/);

    t.dedomena(3); t.palia(); grapse(null);
    r = t.gyros();
    assert.equal(r.kodikos, 1);
    assert.deepEqual(t.kliseis(), [IX], 'φύλλο που λείπει: δεν ανεβαίνουν ούτε τα δεδομένα');
    assert.match(t.anafora(), /ΣΦΑΛΜΑ .*Λ-1 «Δοκιμή»: λείπει από το νέο ευρετήριο/);
  });

  test('ΚΛΑΣΗ-02: νέα ρύθμιση "glb_klasi" ή νέο IFC → το μοντέλο 3D ξανανεβαίνει· αποτυχία του glb-klasi δεν σταματά το ανέβασμα', () => {
    const t = anevasmeno();
    const ifc = t.p('model.ifc');
    writeFileSync(ifc, 'ISO-10303-21;');
    const conf = JSON.parse(readFileSync(t.p('config.json'), 'utf8'));
    conf.erga.dokimi.glb_klasi = { ifc, python: t.p('den_yparxei_python.exe'), pagonis_bim: t.R };
    writeFileSync(t.p('config.json'), JSON.stringify(conf));
    let r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), IDIO_MON, 'μόνο το μοντέλο, με τα GLB όπως είναι');
    assert.ok(t.istoriko().some(x => x.includes('ΠΡΟΕΙΔΟΠΟΙΗΣΗ glb-klasi: δεν βρέθηκε η Python')));
    assert.match(t.anafora(), /Σφάλμα: κανένα/);
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), [], 'ίδια ρύθμιση, ίδιο IFC: τίποτα');
    writeFileSync(ifc, 'ISO-10303-21; νέα αναθεώρηση');
    r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), IDIO_MON, 'νέο IFC → ξανά');
  });

  test('αποτυχία δικτύου: τα ΙΔΙΑ αρχεία ξανά μόνο μετά από 10\' · νέα αλλαγή ή κουμπί → αμέσως', () => {
    const t = anevasmeno();
    t.dedomena(2); t.palia();
    writeFileSync(t.p('xalasmeno'), '');
    assert.equal(t.gyros().kodikos, 1);
    assert.equal(t.kliseis().length, 1);
    const prin = t.istoriko().length;

    assert.match(t.gyros().exodos, /ίδια αρχεία με την τελευταία αποτυχία/);
    assert.deepEqual(t.kliseis(), [], 'όχι κάθε λεπτό');
    assert.equal(t.istoriko().length, prin);
    assert.match(t.anafora(), /ΣΦΑΛΜΑ .*network timeout/, 'το σφάλμα μένει ορατό');

    t.dedomena(3); t.palia();
    t.gyros();
    assert.equal(t.kliseis().length, 1, 'νέα αλλαγή → αμέσως');
    t.gyros('--tora');
    assert.equal(t.kliseis().length, 1, 'κουμπί → αμέσως');

    rmSync(t.p('xalasmeno'));
    t.allaxeK({ apotyxia: { ...t.k().apotyxia, ms: Date.now() - 601_000 } });
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), DED, 'μετά από 10\' ξαναδοκιμάζει μόνο του');
    assert.match(t.anafora(), /Σφάλμα: κανένα/);
  });

  test('μόνιμο σφάλμα (λείπει αρχείο, χαλασμένο config.json) → μία γραμμή ιστορικού ανά 10\', όχι κάθε λεπτό', () => {
    const t = anevasmeno();
    rmSync(t.p('ergo/katopsi.js'));
    const prin = t.istoriko().length;
    for (let i = 0; i < 3; i++) assert.equal(t.gyros().kodikos, 1);
    assert.equal(t.istoriko().length, prin + 1);
    assert.match(t.anafora(), /ΣΦΑΛΜΑ .*λείπει το αρχείο katopsi\.js/);
    t.allaxeK({ sfalma_ms: Date.now() - 601_000 });
    t.gyros();
    assert.equal(t.istoriko().length, prin + 2);

    writeFileSync(t.p('config.json'), '{');
    for (let i = 0; i < 3; i++) assert.equal(t.gyros().kodikos, 1);
    assert.equal(t.istoriko().length, prin + 3);
    assert.match(t.anafora(), /ΣΦΑΛΜΑ .*config\.json/);
    assert.deepEqual(t.kliseis(), []);
  });
});

describe('ΑΝΕΒ-03: ειδοποιήσεις Telegram του ανεβάσματος (στο αρχείο-δέκτη, ποτέ πραγματικό Telegram)', () => {
  const minymata = t => (existsSync(t.p('minymata.txt')) ? readFileSync(t.p('minymata.txt'), 'utf8').split('\n---\n').filter(Boolean) : []);
  const me = t => { t.env.ANEVASMA_MINYMATA_ARXEIO = t.p('minymata.txt'); return t; };

  test('ανέβασμα σελίδας → ένα μήνυμα με έκδοση, ώρα, αλλαγές και σύνδεσμο· κανένα νέο μήνυμα αν δεν άλλαξε τίποτα', () => {
    const t = me(stisimo());
    writeFileSync(t.p('ergo/ΕΚΔΟΣΕΙΣ.json'), JSON.stringify({ ekdoseis: [{ v: '45.12.0', s: 'Νέο κουμπί. Διόρθωση ζουμ' }] }));
    t.palia();
    assert.equal(t.gyros().kodikos, 0);
    const m = minymata(t);
    assert.equal(m.length, 1);
    assert.match(m[0], /^✅ Η σελίδα ανέβηκε: έκδοση 45\.12 \(.*\)\nΑλλαγές:\n• Νέο κουμπί\.\n• Διόρθωση ζουμ\nhttps:\/\/pagonis-elegxoi\.web\.app\/\?ergo=dokimi$/);
    assert.equal(t.k().selida_ekdosi.v, '45.12');
    t.gyros();
    assert.equal(minymata(t).length, 1, 'τίποτα νέο → κανένα μήνυμα');
  });

  test('μοντέλο ανεβασμένο ΧΩΡΙΣ κλάση IFC → ένα μήνυμα, νέα δοκιμή μετά από 10\' (κουμπί: αμέσως)· με επιτυχία σβήνει', () => {
    const t = me(anevasmeno());
    const ifc = t.p('model.ifc');
    writeFileSync(ifc, 'ISO-10303-21;');
    const conf = JSON.parse(readFileSync(t.p('config.json'), 'utf8'));
    conf.erga.dokimi.glb_klasi = { ifc, python: t.p('den_yparxei_python.exe'), pagonis_bim: t.R };
    writeFileSync(t.p('config.json'), JSON.stringify(conf));
    let r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), IDIO_MON);
    assert.equal(minymata(t).length, 1);
    assert.match(minymata(t)[0], /^\[dokimi\] ΠΡΟΕΙΔΟΠΟΙΗΣΗ glb-klasi: δεν βρέθηκε η Python.*ΧΩΡΙΣ κλάση IFC \/ τύπο \/ γονέα.*Νέα δοκιμή κάθε 10'\.$/s);
    assert.equal(t.k().xoris_klasi.montela, t.k().montela);
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), [], 'όχι κάθε λεπτό');
    t.allaxeK({ xoris_klasi: { ...t.k().xoris_klasi, ms: Date.now() - 601_000 } });
    r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), IDIO_MON, 'μετά από 10\' ξανά, μόνο το μοντέλο');
    assert.match(r.exodos + t.istoriko().join('\n'), /νέα δοκιμή εμπλουτισμού/);
    assert.equal(minymata(t).length, 1, 'ίδιο μοντέλο → κανένα νέο μήνυμα');
    assert.equal(t.gyros('--tora').kodikos, 0);
    assert.deepEqual(t.kliseis(), IDIO_MON, 'κουμπί → αμέσως');
    delete conf.erga.dokimi.glb_klasi;            // χωρίς εμπλουτισμό: καμία προειδοποίηση → σβήνει η σημείωση
    writeFileSync(t.p('config.json'), JSON.stringify(conf));
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), IDIO_MON);
    assert.equal(t.k().xoris_klasi, undefined);
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), []);
  });

  test('ΑΝΕΒ-ΑΡΘ-01: "glb_arthroseis" → νέο αποτύπωμα, αρθρώσεις και αναφορά στη βάση· αποτυχία → χωριστή σημείωση, ένα μήνυμα, νέα δοκιμή', () => {
    const t = me(anevasmeno());
    // ψεύτικες εντολές στη θέση της Python, στο αντίγραφο: το trexeMeOrio τρέχει τα «-m pagonis_bim …» με node
    copyFileSync(t.p('scripts/me_orio.mjs'), t.p('scripts/me_orio_arxiko.mjs'));
    copyFileSync(join(REPO, 'scripts/__tests__/glb_pseytiko.mjs'), t.p('scripts/glb_pseytiko.mjs'));
    writeFileSync(t.p('scripts/pseytiki_python.mjs'), `import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pseytikiGlbArthroseis, pseytikiGlbKlasi } from './glb_pseytiko.mjs';
const [, , entoli, eisodos, ifc, exodos] = process.argv.slice(2);
if (entoli === 'glb-klasi') pseytikiGlbKlasi(eisodos, exodos, { ifc });
else if (existsSync(join(process.env.PSEYTIKO, 'xalasmenes_arthroseis'))) { console.error('✗ glb-arthroseis: δοκιμαστικό σφάλμα'); process.exit(2); }
else pseytikiGlbArthroseis(eisodos, exodos, { ifc, provlimata: [{ gid: 'G7', onoma: 'x', provlima: 'y'.repeat(Number(process.env.MIKOS_ANAFORAS || 1)) }] });
`);
    writeFileSync(t.p('scripts/me_orio.mjs'), `import { trexeMeOrio as arxiko } from './me_orio_arxiko.mjs';
import { fileURLToPath } from 'node:url';
export * from './me_orio_arxiko.mjs';
const P = fileURLToPath(new URL('./pseytiki_python.mjs', import.meta.url));
export const trexeMeOrio = (e, o, ...x) => (o[0] === '-m' ? arxiko(process.execPath, [P, ...o], ...x) : arxiko(e, o, ...x));
`);
    mkdirSync(t.p('glb'));
    const s = stisimoGlb(t.p('glb'), { pigi: { eggrafo: 'GEO.ifc', sha256: 'a'.repeat(64) } });
    writeFileSync(join(s.m, VIV), 'lib');
    const conf = JSON.parse(readFileSync(t.p('config.json'), 'utf8'));
    const grapse = o => { Object.assign(conf.erga.dokimi, o); writeFileSync(t.p('config.json'), JSON.stringify(conf)); };
    const vasi = k => { const y = kleidiMontelou(t, k); return (y && JSON.parse(y).json) ?? y; };   // ευρετήριο και αναφορά: σκέτο κείμενο
    grapse({ montela: s.m, glb_klasi: s.rythm });
    let r = t.gyros('--tora');
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), MON);
    assert.equal(vasi('anafora_arthroseis'), undefined, 'χωρίς ρύθμιση: όπως πριν');
    const prin = t.k().montela;

    writeFileSync(t.p('xalasmenes_arthroseis'), '');
    grapse({ glb_arthroseis: {} });
    r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), IDIO_MON, 'νέο κλειδί → νέο αποτύπωμα· χωρίς αρθρώσεις το μοντέλο είναι ίδιο, άρα δεν ξανανεβαίνει');
    assert.notEqual(t.k().montela, prin);
    assert.equal(t.k().xoris_arthroseis.montela, t.k().montela);
    assert.equal(t.k().xoris_klasi, undefined, 'η κλάση IFC μπήκε κανονικά');
    assert.equal(minymata(t).length, 1);
    assert.match(minymata(t)[0], /ΠΡΟΕΙΔΟΠΟΙΗΣΗ glb-arthroseis: .*δοκιμαστικό σφάλμα.*ΧΩΡΙΣ αρθρώσεις.*Νέα δοκιμή κάθε 10'\.$/s);
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), [], 'όχι κάθε λεπτό');

    rmSync(t.p('xalasmenes_arthroseis'));
    t.allaxeK({ xoris_arthroseis: { ...t.k().xoris_arthroseis, ms: Date.now() - 601_000 } });
    r = t.gyros();
    assert.equal(r.kodikos, 0, r.exodos);
    assert.deepEqual(t.kliseis(), MON, 'νέα δοκιμή μετά από 10\'');
    assert.equal(t.k().xoris_arthroseis, undefined);
    assert.ok(t.istoriko().some(x => x.includes('έχει πλέον αρθρώσεις')));
    assert.equal(JSON.parse(vasi('anafora_arthroseis')).provlimata.length, 1);
    assert.match(Buffer.from(JSON.parse(vasi('st')).b64, 'base64').toString('utf8'), /"arth":/);
    assert.equal(JSON.parse(vasi('index')).pigi.sha256, 'a'.repeat(64));
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(t.kliseis(), [], 'τα provlimata δεν φέρνουν νέα δοκιμή');
    assert.equal(minymata(t).length, 1);

    // GLB με αρθρώσεις που δεν περνούν το etoimase (αναφορά πάνω από το όριο της βάσης) → ένα βήμα πίσω: glb-klasi, όχι αρχικά
    rmSync(t.p('.katastasi/montelo_emploutismeno'), { recursive: true });   // ίδια είσοδος, άλλο αποτέλεσμα της ψεύτικης εντολής: όχι από τη μνήμη
    const x = spawnSync(process.execPath, [t.p('scripts/montela.mjs'), 'dokimi', '--elegxos'], { cwd: t.R, env: { ...t.env, MIKOS_ANAFORAS: '10000001' }, encoding: 'utf8' });
    assert.equal(x.status, 0, x.stderr);
    assert.match(x.stdout, /ΠΡΟΕΙΔΟΠΟΙΗΣΗ glb-arthroseis: τα GLB με αρθρώσεις δεν περνούν τον έλεγχο/);
    assert.doesNotMatch(x.stdout, /ΧΩΡΙΣ κλάση IFC|anafora_arthroseis/);
    assert.match(x.stdout, /✓ Έλεγχος εντάξει/);
  });

  test('αποτυχία ανεβάσματος → ένα μήνυμα με αιτία· ίδιο σφάλμα δεν ξαναστέλνεται· λύση → «λειτουργεί ξανά»', () => {
    const t = me(anevasmeno());
    rmSync(t.p('minymata.txt'), { force: true });
    t.dedomena(2); t.palia();
    writeFileSync(t.p('xalasmeno'), '');
    assert.equal(t.gyros().kodikos, 1);
    assert.match(minymata(t)[0], /^⚠ Το ανέβασμα της σελίδας δεν έγινε\.\nΑιτία: .*network timeout/);
    t.gyros('--tora');
    assert.equal(minymata(t).length, 1, 'ίδιο σφάλμα: ένα μήνυμα');
    rmSync(t.p('xalasmeno'));
    t.allaxeK({ apotyxia: { ...t.k().apotyxia, ms: Date.now() - 601_000 } });
    assert.equal(t.gyros().kodikos, 0);
    assert.equal(minymata(t).length, 2);
    assert.equal(minymata(t)[1], '✅ Το ανέβασμα λειτουργεί ξανά.');
    t.dedomena(3); t.palia();
    assert.equal(t.gyros().kodikos, 0);
    assert.equal(minymata(t).length, 2, 'η ανάκαμψη στέλνεται μία φορά');
  });

  test('Telegram που πέφτει δεν σταματά το ανέβασμα (κωδικός 0, σημείωση στο ιστορικό)', () => {
    const t = stisimo();
    t.env.ANEVASMA_MINYMATA_ARXEIO = t.p('δεν/υπάρχει/φάκελος/minymata.txt');
    t.palia();
    assert.equal(t.gyros().kodikos, 0);
    assert.ok(t.kliseis().includes('deploy'));
    assert.ok(t.istoriko().some(x => /Telegram/.test(x)));
  });

  test('με bot συνεργατών, πάνε και εκεί ΜΟΝΟ τα μηνύματα ανεβάσματος (αποτυχία, «λειτουργεί ξανά»)', () => {
    const t = me(anevasmeno());
    const syn = () => (existsSync(t.p('synergates.txt')) ? readFileSync(t.p('synergates.txt'), 'utf8').split('\n---\n').filter(Boolean) : []);
    t.env.ANEVASMA_SYNERGATES_ARXEIO = t.p('synergates.txt');
    rmSync(t.p('minymata.txt'), { force: true });
    t.dedomena(2); t.palia();
    writeFileSync(t.p('xalasmeno'), '');
    assert.equal(t.gyros().kodikos, 1);
    rmSync(t.p('xalasmeno'));
    t.allaxeK({ apotyxia: { ...t.k().apotyxia, ms: Date.now() - 601_000 } });
    assert.equal(t.gyros().kodikos, 0);
    assert.deepEqual(syn(), minymata(t));
    assert.equal(syn().length, 2);
    assert.match(syn()[0], /^⚠ Το ανέβασμα της σελίδας δεν έγινε\./);
    assert.equal(syn()[1], '✅ Το ανέβασμα λειτουργεί ξανά.');
  });

  test('bot συνεργατών που πέφτει → ο Γιώργος παίρνει το μήνυμα, κωδικός 0, μία γραμμή στο ιστορικό', () => {
    const t = me(stisimo());
    t.env.ANEVASMA_SYNERGATES_ARXEIO = t.p('δεν/υπάρχει/synergates.txt');
    t.palia();
    assert.equal(t.gyros().kodikos, 0);
    assert.equal(minymata(t).length, 1);
    assert.equal(t.istoriko().filter(x => /Telegram συνεργατών/.test(x)).length, 1);
  });

  test('μέσα σε δοκιμή, χωρίς αρχείο-δέκτη, δεν στέλνεται τίποτα πουθενά', () => {
    const t = stisimo();
    t.palia();
    assert.equal(t.gyros().kodikos, 0);
    assert.ok(!existsSync(t.p('minymata.txt')));
  });
});
