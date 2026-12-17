// Δοκιμές του αυτόματου ανεβάσματος (ΣΥΜΠ-07 σημ. 3): ολόκληρο το sygxronismos.mjs ως διεργασία, σε αντίγραφο του
// repository σε προσωρινό φάκελο, με ΨΕΥΤΙΚΟ firebase στο PATH. Καμία σύνδεση, κανένα αρχείο του πραγματικού έργου.
// Οι χρόνοι μικραίνουν ΜΟΝΟ στο αντίγραφο· οι πραγματικοί ελέγχονται στο πρώτο τεστ.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const PIGI = readFileSync(join(REPO, 'scripts/sygxronismos.mjs'), 'utf8');
const VIV = 'elegxoi3d_three-0.170.0.js';
const sha = b => createHash('sha256').update(b).digest('hex');
const XRONOI = { HSYXIA_MS: '1_000', ANAMONI_MS: '2_500', BIMA_MS: '100' };   // στο αντίγραφο

const PSEYTIKO = `import { appendFileSync, copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const D = process.env.PSEYTIKO, [entoli, diadromi, arxeio] = process.argv.slice(2);
appendFileSync(join(D, 'kliseis.txt'), entoli + ' ' + (entoli === 'deploy' ? '' : diadromi) + '\\n');
if (existsSync(join(D, 'xalasmeno'))) { console.error('Error: network timeout'); process.exit(1); }
const vasi = join(D, 'vasi' + String(diadromi).replaceAll('/', '_') + '.json');
if (entoli === 'database:set') copyFileSync(arxeio, vasi);
if (entoli === 'database:get') copyFileSync(vasi, process.argv[process.argv.indexOf('--output') + 1]);
`;

const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true, maxRetries: 5 }); });

function stisimo(xronoi = {}) {
  const R = mkdtempSync(join(tmpdir(), 'sygx-'));
  fakeloi.push(R);
  const p = (...a) => join(R, ...a);
  for (const f of ['scripts', 'public', 'ergo', '3d', 'bin']) mkdirSync(p(f));
  for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) copyFileSync(join(REPO, 'scripts', a), p('scripts', a));
  copyFileSync(join(REPO, 'public/arxeia.js'), p('public/arxeia.js'));
  copyFileSync(join(REPO, 'firebase.json'), p('firebase.json'));
  let s = PIGI;
  for (const [k, v] of Object.entries({ ...XRONOI, ...xronoi })) {
    const re = new RegExp(`^const ${k} = [^;]+;`, 'm');
    assert.match(s, re);
    s = s.replace(re, `const ${k} = ${v};`);
  }
  writeFileSync(p('scripts/sygxronismos.mjs'), s);
  writeFileSync(p('scripts/viewer.mjs'), "console.log('✓ ψεύτικη σελίδα');\n");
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
      for (const f of ['ergo', '3d', 'public']) for (const a of readdirSync(p(f))) utimesSync(p(f, a), tora, tora);
    },
    env: { ...process.env, PSEYTIKO: R },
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
      return k.map(x => x.trim());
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
const MON = ['database:set /montela/dokimi', 'database:get /montela/dokimi'];

describe('ΣΥΜΠ-07 σημ. 3: έλεγχος κάθε 1\', ανέβασμα 30\'\' μετά την τελευταία αλλαγή', () => {
  test('οι πραγματικοί χρόνοι: 30\'\' ησυχία, αναμονή μέσα στον γύρο < 1\', ίδια αποτυχία κάθε 10\' · Task Scheduler κάθε 1\'', () => {
    const timi = o => Function(`return ${new RegExp(`^const ${o} = ([^;]+);`, 'm').exec(PIGI)[1]}`)();
    assert.equal(timi('HSYXIA_MS'), 30_000);
    assert.ok(timi('ANAMONI_MS') > timi('HSYXIA_MS') && timi('ANAMONI_MS') < 60_000);
    assert.equal(timi('XANA_MS'), 600_000);
    assert.match(readFileSync(join(REPO, 'scripts/egkatastasi.ps1'), 'utf8'), /\/SC MINUTE \/MO 1 /);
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
