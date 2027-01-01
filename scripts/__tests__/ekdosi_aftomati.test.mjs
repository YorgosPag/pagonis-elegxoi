// ΕΚΔ-03: αυτόματος αριθμός έκδοσης. Όλα σε προσωρινό φάκελο: συνθετικό ΕΚΔΟΣΕΙΣ.json, δικό του git, ψεύτικο firebase.
// Το αληθινό αρχείο εκδόσεων δεν διαβάζεται και δεν γράφεται ποτέ από εδώ.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { aftomatiEkdosi, epomenosArithmos, GENIKO_KEIMENO, keimenoEggrafis, meNeaEggrafi, oraEggrafis, selidaAnevike } from '../ekdosi_aftomati.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const VIV = 'elegxoi3d_three-0.170.0.js';
const PALIES = [
  { v: '46.10.0', t: '30/12/2026 09:27 μ.μ.', tags: ['Σελίδα'], s: 'Παλιά αλλαγή: «εισαγωγικά», <b>, \\ και 1,40 μ.' },
  { v: '46.9.1', t: '29/12/2026 10:00 π.μ.', tags: ['Διόρθωση'], s: 'Ακόμη πιο παλιά.' },
  { v: 44, t: '1/12/2026', s: 'Ακέραιος αριθμός, όπως οι πρώτες.' },
];
// ιδιαίτερη μορφή επίτηδες: κενά και σειρά που ένα JSON.stringify θα άλλαζε
const KEIMENO = `{\n  "_odhgies": "Η πρώτη εγγραφή είναι η τρέχουσα.",\n  "ekdoseis": [\n    ${PALIES.map(e => JSON.stringify(e).replaceAll('":', '" : ')).join(',\n    ')}\n  ]\n}\n`;

const PSEYTIKO = `import { appendFileSync, copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const D = process.env.PSEYTIKO, [entoli, diadromi, arxeio] = process.argv.slice(2), vasi = join(D, 'vasi.json');
appendFileSync(join(D, 'kliseis.txt'), entoli + '\\n');
if (existsSync(join(D, 'xalasmeno_' + entoli.replace(':', '_')))) { console.error('Error: network timeout'); process.exit(1); }
if (entoli === 'database:set') copyFileSync(arxeio, vasi);
if (entoli === 'database:get') { const k = process.argv[process.argv.indexOf('--output') + 1]; if (existsSync(vasi)) copyFileSync(vasi, k); else writeFileSync(k, 'null'); }
`;

const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); });
const neosFakelos = () => { const R = mkdtempSync(join(tmpdir(), 'ekd3-')); fakeloi.push(R); return R; };

function git(R, ...o) {
  const r = spawnSync('git', ['-c', 'user.name=Δοκιμή', '-c', 'user.email=dokimi@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=.kanena', '-c', 'core.autocrlf=false', ...o], { cwd: R, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
}
/** Merge όπως του GitHub: κλάδος, commit, «Merge pull request #n …» με τον τίτλο του PR στο σώμα. Επιστρέφει το νέο sha. */
function pr(R, n, titlos, arxeio = 'public/selida.js') {
  git(R, 'checkout', '-q', '-b', `k${n}`);
  writeFileSync(join(R, arxeio), `// ${n}\n`);
  git(R, 'add', '-f', arxeio);
  git(R, 'commit', '-q', '-m', `εσωτερικό commit ${n}`);
  git(R, 'checkout', '-q', 'main');
  git(R, 'merge', '-q', '--no-ff', `k${n}`, '-m', `Merge pull request #${n} from x/k${n}`, '-m', titlos);
  return git(R, 'rev-parse', 'HEAD');
}

/** Ολόκληρο το ανέβασμα σε αντίγραφο, με την 46.10 ήδη στη σελίδα. */
function anevasmeno() {
  const R = neosFakelos(), p = (...a) => join(R, ...a);
  for (const f of ['scripts', 'public/v3', 'ergo', 'bin']) mkdirSync(p(f), { recursive: true });
  for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) copyFileSync(join(REPO, 'scripts', a), p('scripts', a));
  for (const a of readdirSync(join(REPO, 'public')).filter(x => /^[\w-]+\.js$/.test(x))) copyFileSync(join(REPO, 'public', a), p('public', a));   // όσα εισάγουν τα scripts
  cpSync(join(REPO, 'public/v3'), p('public/v3'), { recursive: true });
  copyFileSync(join(REPO, 'firebase.json'), p('firebase.json'));
  let s = readFileSync(p('scripts/sygxronismos.mjs'), 'utf8');
  for (const [k, v] of Object.entries({ HSYXIA_MS: '1_000', HSYXIA_TORA_MS: '1_000', ANAMONI_MS: '2_500', BIMA_MS: '100' })) {
    const re = new RegExp(`^const ${k} = [^;]+;`, 'm');
    assert.match(s, re);
    s = s.replace(re, `const ${k} = ${v};`);
  }
  writeFileSync(p('scripts/sygxronismos.mjs'), s);
  // η σελίδα = η πηγή χωρίς τα σχόλιά της, ώστε να υπάρχει και αλλαγή πηγής που δεν αλλάζει τη σελίδα
  writeFileSync(p('scripts/viewer.mjs'), `import { readFileSync, writeFileSync } from 'node:fs';
writeFileSync(new URL('../public/index.html', import.meta.url), readFileSync(new URL('../ergo/ΕΛΕΓΧΟΙ.html', import.meta.url), 'utf8').replace(/<!--.*?-->/g, ''));\n`);
  writeFileSync(p('scripts/epalithefsi_selidas.mjs'), "console.log('✓ ίδια');\n");
  writeFileSync(p('config.json'), JSON.stringify({ selida: 'dokimi', erga: { dokimi: { fakelos: p('ergo') } } }));
  writeFileSync(p('bin/firebase.mjs'), PSEYTIKO);
  writeFileSync(p('bin/firebase.cmd'), `@"${process.execPath}" "%~dp0firebase.mjs" %*\r\n`);
  writeFileSync(p('bin/firebase'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/firebase.mjs" "$@"\n`);
  chmodSync(p('bin/firebase'), 0o755);
  writeFileSync(p('public', VIV), 'lib');
  writeFileSync(p('ergo/ΕΛΕΓΧΟΙ.html'), '<html>');
  writeFileSync(p('ergo/ΕΚΔΟΣΕΙΣ.json'), KEIMENO);
  writeFileSync(p('.gitignore'), '*\n!/public/\n!/public/**\n/public/ekdosi.json\n/public/index.html\n');
  const env = { ...process.env, PSEYTIKO: R, PAGONIS_CONFIG: undefined, ANEVASMA_MINYMATA_ARXEIO: p('minymata.txt') };
  const kPath = Object.keys(env).find(x => x.toUpperCase() === 'PATH');
  env[kPath] = p('bin') + delimiter + env[kPath];
  const t = {
    R, p,
    dedomena(n) {
      writeFileSync(p('ergo/ergo.js'), `ELEGXOI.ergo(${JSON.stringify({ id: 'dokimi', n, arxeia: ['katopsi.js'] })});`);
      writeFileSync(p('ergo/katopsi.js'), `ELEGXOI.katopsi(${JSON.stringify({ n })});`);
    },
    gyros(kodikos = 0) {
      const tora = Date.now() / 1000 - 600;
      for (const f of ['ergo', 'public', 'public/v3']) for (const a of readdirSync(p(f))) utimesSync(p(f, a), tora, tora);
      const r = spawnSync(process.execPath, [p('scripts/sygxronismos.mjs'), '--tora'], { env, encoding: 'utf8' });
      assert.equal(r.status, kodikos, r.stdout + r.stderr);
      return r.stdout + r.stderr;
    },
    keimeno: () => readFileSync(p('ergo/ΕΚΔΟΣΕΙΣ.json'), 'utf8'),
    ekdoseis: () => JSON.parse(t.keimeno()).ekdoseis,
    stiSelida: () => JSON.parse(JSON.parse(readFileSync(p('vasi.json'), 'utf8')).ergo).ekdosi,
    minymata: () => (existsSync(p('minymata.txt')) ? readFileSync(p('minymata.txt'), 'utf8').split('\n---\n').filter(Boolean) : []),
    epityxies: () => t.minymata().filter(x => x.includes('Η σελίδα ανέβηκε')),
    k: () => JSON.parse(readFileSync(p('.katastasi/dokimi.json'), 'utf8')),
    istoriko: () => readFileSync(p('.katastasi/istoriko.log'), 'utf8'),
    deploy: () => readFileSync(p('kliseis.txt'), 'utf8').split('\n').filter(x => x === 'deploy').length,
  };
  t.dedomena(1);
  git(R, 'init', '-q', '-b', 'main');
  git(R, 'add', 'public');
  git(R, 'commit', '-q', '-m', 'αρχή');
  t.gyros();
  assert.equal(t.keimeno(), KEIMENO, 'πρώτο ανέβασμα: άγνωστη η προηγούμενη έκδοση, τίποτα δεν γράφεται');
  assert.equal(t.k().selida_ekdosi.v, '46.10');
  assert.equal(t.epityxies().length, 1);
  return t;
}

describe('ΕΚΔ-03: ολόκληρο το ανέβασμα', { concurrency: false }, () => {
  test('νέος κώδικας χωρίς εγγραφή → ακριβώς μία νέα, με αριθμό, ώρα και τίτλους PR· σελίδα και Telegram ίδια', () => {
    const t = anevasmeno();
    pr(t.R, 7, 'Νέο κουμπί ζουμ (#7)');
    pr(t.R, 8, 'Εσωτερικό εργαλείο', 'allo.txt');
    pr(t.R, 9, 'Διόρθωση ύψους');
    const prin = Date.now();
    t.gyros();
    const [nea, ...ypoloipes] = t.ekdoseis();
    assert.deepEqual(ypoloipes, PALIES);
    assert.equal(nea.v, '46.11.0');
    const lepta = []; for (let ms = prin; ms < Date.now() + 60_000; ms += 60_000) lepta.push(oraEggrafis(new Date(ms)));
    assert.ok(lepta.includes(nea.t), `ώρα του ανεβάσματος: ${nea.t}`);
    assert.deepEqual(nea.tags, ['Σελίδα']);
    assert.equal(nea.s, 'Διόρθωση ύψους. Νέο κουμπί ζουμ.', 'μόνο PR που άλλαξαν το public/, ο νεότερος πρώτος');
    assert.deepEqual(t.stiSelida(), nea, 'η σελίδα δείχνει την ίδια εγγραφή');
    assert.equal(t.k().selida_ekdosi.v, '46.11');
    assert.equal(t.epityxies().length, 2, 'ένα μήνυμα για τη νέα έκδοση');
    assert.match(t.epityxies()[1], /έκδοση 46\.11 .*\nΑλλαγές:\n• Διόρθωση ύψους\.\n• Νέο κουμπί ζουμ/);
    const meta = t.keimeno();
    t.gyros();
    assert.equal(t.keimeno(), meta, 'τίποτα νέο → κανένας αριθμός');
    pr(t.R, 10, 'Τρίτη αλλαγή');
    t.gyros();
    assert.deepEqual([t.ekdoseis()[0].v, t.ekdoseis()[0].s], ['46.12.0', 'Τρίτη αλλαγή.'], 'οι επόμενοι τίτλοι αρχίζουν από την προηγούμενη έκδοση');
  });

  test('εγγραφή με το χέρι που ανέβηκε πριν από τον κώδικά της → ο κώδικας παίρνει τον επόμενο αριθμό', () => {
    const t = anevasmeno();
    const xeri = { v: '46.11.0', t: '31/12/2026 08:00 μ.μ.', tags: ['Σελίδα'], s: 'Δική μου περιγραφή.' };
    writeFileSync(t.p('ergo/ΕΚΔΟΣΕΙΣ.json'), meNeaEggrafi(KEIMENO, xeri));
    t.gyros();
    assert.deepEqual(t.ekdoseis(), [xeri, ...PALIES], 'μόνο δεδομένα → κανένας αυτόματος αριθμός');
    assert.equal(t.stiSelida().v, '46.11.0');
    pr(t.R, 7, 'Ο κώδικας που περιγράφει');
    t.gyros();
    const [nea, ...ypoloipes] = t.ekdoseis();
    assert.deepEqual([nea.v, nea.s], ['46.12.0', 'Ο κώδικας που περιγράφει.']);
    assert.deepEqual(ypoloipes, [xeri, ...PALIES], 'η εγγραφή με το χέρι μένει ίδια');
    assert.equal(t.stiSelida().v, '46.12.0');
  });

  test('νέα εγγραφή με το χέρι → δεν γράφεται δεύτερη, και οι επόμενοι τίτλοι αρχίζουν μετά από αυτήν', () => {
    const t = anevasmeno();
    pr(t.R, 7, 'Γραμμένο με το χέρι');
    const xeri = meNeaEggrafi(KEIMENO, { v: '46.10.1', t: '31/12/2026 08:00 μ.μ.', tags: ['Διόρθωση'], s: 'Δική μου περιγραφή.' });
    writeFileSync(t.p('ergo/ΕΚΔΟΣΕΙΣ.json'), xeri);
    t.gyros();
    assert.equal(t.keimeno(), xeri);
    assert.equal(t.stiSelida().v, '46.10.1');
    assert.match(t.istoriko(), /δεν γράφτηκε αυτόματα \(υπάρχει ήδη νέα εγγραφή, η 46\.10\.1\)/);
    pr(t.R, 8, 'Επόμενη αλλαγή');
    t.gyros();
    assert.deepEqual([t.ekdoseis()[0].v, t.ekdoseis()[0].s], ['46.11.0', 'Επόμενη αλλαγή.']);
  });

  for (const [ti, entoli] of [['του deploy', 'deploy'], ['των δεδομένων', 'database_set']]) {
    test(`αποτυχία ${ti} και επανάληψη → ο αριθμός ανεβαίνει μία φορά, ένα μήνυμα`, () => {
      const t = anevasmeno();
      pr(t.R, 7, 'Νέο κουμπί');
      writeFileSync(t.p(`xalasmeno_${entoli}`), '');
      t.gyros(1);
      const meta = t.keimeno();
      assert.equal(t.ekdoseis()[0].v, '46.11.0');
      assert.equal(t.epityxies().length, 1, 'απέτυχε → όχι «ανέβηκε»');
      t.gyros(1);
      assert.equal(t.keimeno(), meta);
      pr(t.R, 8, 'Μπήκε ανάμεσα');
      rmSync(t.p(`xalasmeno_${entoli}`));
      t.gyros();
      assert.equal(t.keimeno(), meta);
      assert.equal(t.stiSelida().v, '46.11.0');
      assert.equal(t.epityxies().length, 2);
      pr(t.R, 9, 'Μετά');
      t.gyros();
      assert.deepEqual([t.ekdoseis()[0].v, t.ekdoseis()[0].s], ['46.12.0', 'Μετά. Μπήκε ανάμεσα.'], 'ό,τι μπήκε ανάμεσα δεν χάνεται');
    });
  }

  test('μόνο δεδομένα, ή αλλαγή της πηγής που δεν αλλάζει τη σελίδα → κανένας αριθμός', () => {
    const t = anevasmeno(), deploy = t.deploy();
    t.dedomena(2);
    t.gyros();
    assert.equal(t.stiSelida().v, '46.10.0');
    writeFileSync(t.p('ergo/ΕΛΕΓΧΟΙ.html'), '<html><!-- σχόλιο -->');
    t.gyros();
    assert.equal(t.deploy(), deploy);
    assert.equal(t.keimeno(), KEIMENO);
    assert.ok(!existsSync(t.p('ergo/_backup')));
  });

  test('αρχείο που δεν διαβάζεται → μένει όπως είναι, το ανέβασμα συνεχίζει, η αιτία στο log', () => {
    const t = anevasmeno(), deploy = t.deploy();
    pr(t.R, 7, 'Νέο κουμπί');
    writeFileSync(t.p('ergo/ΕΚΔΟΣΕΙΣ.json'), '{ "ekdoseis": [ μισό');
    t.gyros();
    assert.equal(t.keimeno(), '{ "ekdoseis": [ μισό');
    assert.equal(t.deploy(), deploy + 1);
    assert.match(t.istoriko(), /δεν γράφτηκε αυτόματα \(ΕΚΔΟΣΕΙΣ\.json: /);
    writeFileSync(t.p('ergo/ΕΚΔΟΣΕΙΣ.json'), KEIMENO);
    pr(t.R, 8, 'Επόμενο');
    t.gyros();
    assert.equal(t.ekdoseis()[0].s, 'Επόμενο. Νέο κουμπί.', 'οι τίτλοι που δεν γράφτηκαν μπαίνουν στην επόμενη');
  });
});

describe('ΕΚΔ-03: η εγγραφή στο αρχείο', () => {
  const stisimo = (keimeno = KEIMENO) => {
    const R = neosFakelos();
    writeFileSync(join(R, 'ΕΚΔΟΣΕΙΣ.json'), keimeno);
    const k = { selida_ekdosi: { v: '46.10' } };
    return { R, k, keimeno: () => readFileSync(join(R, 'ΕΚΔΟΣΕΙΣ.json'), 'utf8'), grapse: (o = {}) => aftomatiEkdosi({ k, fakelos: R, publicF: R, riza: R, ...o }) };
  };

  test('οι παλιές εγγραφές μένουν ίδιες byte προς byte, και το αντίγραφο είναι το αρχείο όπως ήταν', () => {
    for (const keimeno of [KEIMENO, KEIMENO.replaceAll('\n', '\r\n')]) {
      const t = stisimo(keimeno);
      assert.deepEqual(t.grapse(), { v: '46.11.0', aitia: null });
      const i = keimeno.indexOf('[') + 1, neo = t.keimeno();
      assert.ok(neo.startsWith(keimeno.slice(0, i)) && neo.endsWith(keimeno.slice(i)));
      assert.equal(JSON.parse(neo).ekdoseis[0].s, `${GENIKO_KEIMENO}.`, 'χωρίς git: γενικό κείμενο');
      assert.equal(/[^\r]\n/.test(neo), !keimeno.includes('\r\n'), 'ίδιες αλλαγές γραμμής');
      assert.deepEqual(readdirSync(join(t.R, '_backup')), ['ΕΚΔΟΣΕΙΣ_pro_46.11.0.json']);
      assert.equal(readFileSync(join(t.R, '_backup/ΕΚΔΟΣΕΙΣ_pro_46.11.0.json'), 'utf8'), keimeno);
    }
  });

  test('το αρχείο άλλαξε από την ανάγνωση → μένει η αλλαγή του άλλου, τίποτα δικό μας', () => {
    const t = stisimo(), allou = KEIMENO.replace('Ακόμη πιο παλιά', 'Το διόρθωσε άλλος');
    const r = t.grapse({ prinGrapsei: () => writeFileSync(join(t.R, 'ΕΚΔΟΣΕΙΣ.json'), allou) });
    assert.equal(r.v, null);
    assert.match(r.aitia, /άλλαξε την ώρα της εγγραφής/);
    assert.equal(t.keimeno(), allou);
    assert.equal(t.k.ekdosi_ekkremei, undefined);
    assert.deepEqual(readdirSync(t.R).filter(x => x.endsWith('.tmp')), []);
  });

  test('λείπει, χωρίς αριθμό, ή ο επόμενος υπάρχει ήδη → τίποτα δεν γράφεται, με αιτία', () => {
    const t = stisimo();
    rmSync(join(t.R, 'ΕΚΔΟΣΕΙΣ.json'));
    assert.match(t.grapse().aitia, /ENOENT/);
    for (const [ekdoseis, aitia] of [[[], /δεν έχει αριθμό/], [[{ s: 'x' }], /δεν έχει αριθμό/], [[PALIES[0], { v: '46.11.0' }], /υπάρχει ήδη πιο κάτω/]]) {
      const x = stisimo(JSON.stringify({ ekdoseis })), prin = x.keimeno(), r = x.grapse();
      assert.equal(r.v, null);
      assert.match(r.aitia, aitia);
      assert.equal(x.keimeno(), prin);
    }
  });

  test('αριθμός, ώρα Ελλάδας, κείμενο', () => {
    assert.deepEqual(['46.138.0', '46.138.2', '46.9', '46', 46, 'x', null].map(epomenosArithmos), ['46.139.0', '46.139.0', '46.10.0', null, null, null, null]);
    assert.deepEqual(['2026-12-31T19:27:00Z', '2026-12-31T22:05:00Z', '2026-07-01T09:00:00Z', '2026-07-01T06:30:00Z'].map(x => oraEggrafis(new Date(x))),
      ['31/12/2026 09:27 μ.μ.', '01/01/2027 12:05 π.μ.', '01/07/2026 12:00 μ.μ.', '01/07/2026 09:30 π.μ.']);
    assert.match(keimenoEggrafis(Array.from({ length: 15 }, (_, i) => `Τ${i}`)), /Τ11\. Και άλλες αλλαγές: 3\.$/);
    const k = { ekdosi_ekkremei: '46.11', ekdosi_aftomati: '46.11', ekdosi_sha: 'a' };
    selidaAnevike(k, 'b');
    assert.deepEqual(k, { ekdosi_sha: 'a' });
  });
});
