// ΥΠΟΔ-03: δρομολόγηση υπερχείλισης του CI (scripts/dromologisi.mjs + job «dromologisi» των workflows).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { HOSTED, ORIO_PROEPILOGI, apofasi } from '../dromologisi.mjs';

const GRAFEIO = '["self-hosted","grafeio"]';
const FAK = new URL('../../.github/workflows/', import.meta.url);
const WORKFLOWS = readdirSync(FAK).filter(x => /\.ya?ml$/.test(x)).map(f => ({ f, yml: readFileSync(new URL(f, FAK), 'utf8') }));

/** jobs ενός workflow: { id → γραμμές του job (χωρίς σχόλια ολόκληρης γραμμής) }. */
function jobs(yml) {
  const grammes = yml.split(/\r?\n/);
  const arxi = grammes.findIndex(g => /^jobs:\s*$/.test(g));
  const apotelesma = {};
  if (arxi < 0) return apotelesma;
  let job = null;
  for (const g of grammes.slice(arxi + 1)) {
    if (/^[^\s#]/.test(g)) break;
    const m = /^ {2}([A-Za-z0-9_-]+):\s*(#.*)?$/.exec(g);
    if (m) { job = m[1]; apotelesma[job] = []; continue; }
    if (job && !/^\s*#/.test(g)) apotelesma[job].push(g);
  }
  return apotelesma;
}
const kodikas = grammes => grammes.join('\n');

/** Το bash του βήματος «Απόφαση runner» (block scalar μετά το run: |). */
function bashApofasis(grammes) {
  const i = grammes.findIndex(g => /^\s+- name: Απόφαση runner\s*$/.test(g));
  assert.ok(i >= 0, 'βήμα «Απόφαση runner»');
  const r = grammes.findIndex((g, k) => k > i && /^\s+run: \|\s*$/.test(g));
  const esoxi = grammes[r + 1].match(/^\s*/)[0].length;
  const soma = [];
  for (const g of grammes.slice(r + 1)) {
    if (g.trim() && g.match(/^\s*/)[0].length < esoxi) break;
    soma.push(g.slice(esoxi));
  }
  return soma.join('\n') + '\n';
}

function vresBash() {
  if (process.platform !== 'win32') return 'bash';
  // όχι το bash.exe του System32 (WSL): το Git Bash, όπως στους runners του γραφείου
  return ['C:/Program Files/Git/bin/bash.exe', 'C:/Program Files/Git/usr/bin/bash.exe'].find(f => existsSync(f)) || null;
}

const PERIPTOSEIS = [
  { energo: undefined, oura: 50, orio: '', runsOn: GRAFEIO },          // ανενεργό ⇒ γραφείο ό,τι κι αν λέει η ουρά
  { energo: '', oura: 50, orio: '', runsOn: GRAFEIO },
  { energo: '0', oura: 50, orio: '', runsOn: GRAFEIO },
  { energo: 'true', oura: 50, orio: '', runsOn: GRAFEIO },            // μόνο το '1' ενεργοποιεί
  { energo: ' 1', oura: 50, orio: '', runsOn: GRAFEIO },
  { energo: '1', oura: 3, orio: '', runsOn: GRAFEIO },                // στο όριο: ακόμα γραφείο
  { energo: '1', oura: 4, orio: '', runsOn: GRAFEIO },                // πάνω από το όριο: GitHub
  { energo: '1', oura: 0, orio: '', runsOn: GRAFEIO },
  { energo: '1', oura: '', orio: '', runsOn: GRAFEIO },               // το API απέτυχε
  { energo: '1', oura: 'null', orio: '', runsOn: GRAFEIO },
  { energo: '1', oura: '-5', orio: '', runsOn: GRAFEIO },
  { energo: '1', oura: '7\n', orio: '', runsOn: GRAFEIO },
  { energo: '1', oura: 10, orio: '10', runsOn: GRAFEIO },
  { energo: '1', oura: 11, orio: '10', runsOn: GRAFEIO },
  { energo: '1', oura: 1, orio: '0', runsOn: GRAFEIO },
  { energo: '1', oura: 5, orio: 'πολλά', runsOn: GRAFEIO },           // άκυρο όριο ⇒ 3
  { energo: '1', oura: 2, orio: 'πολλά', runsOn: GRAFEIO },
  { energo: '1', oura: 9, orio: '08', runsOn: GRAFEIO },
  { energo: '1', oura: 2, orio: '', runsOn: '' },                     // χωρίς RUNS_ON: ubuntu-latest όπως σήμερα
  { energo: '', oura: 2, orio: '', runsOn: '' },
];

describe('ΥΠΟΔ-03: apofasi() — πού τρέχουν οι φορητές δουλειές', () => {
  test('ανενεργό (οτιδήποτε εκτός από ακριβώς «1») ⇒ πάντα RUNS_ON, όπως σήμερα', () => {
    for (const energo of [undefined, null, '', '0', 'true', true, 1.5, ' 1', '1 ']) {
      assert.equal(apofasi({ energo, oura: 99, orio: '1', runsOn: GRAFEIO }), GRAFEIO, String(energo));
    }
    assert.equal(apofasi({ energo: 1, oura: 99, runsOn: GRAFEIO }), HOSTED, 'ο αριθμός 1 = «1»');
    assert.equal(apofasi(), HOSTED, 'χωρίς RUNS_ON ⇒ ubuntu-latest, όπως το σημερινό fallback');
  });

  test('ενεργό: ουρά πάνω από το όριο ⇒ ubuntu-latest· ως και το όριο ⇒ γραφείο', () => {
    assert.equal(ORIO_PROEPILOGI, 3);
    assert.equal(apofasi({ energo: '1', oura: 3, runsOn: GRAFEIO }), GRAFEIO);
    assert.equal(apofasi({ energo: '1', oura: 4, runsOn: GRAFEIO }), HOSTED);
    assert.equal(apofasi({ energo: '1', oura: '12', orio: '12', runsOn: GRAFEIO }), GRAFEIO);
    assert.equal(apofasi({ energo: '1', oura: '13', orio: '12', runsOn: GRAFEIO }), HOSTED);
    assert.equal(apofasi({ energo: '1', oura: 1, orio: 'x', runsOn: GRAFEIO }), GRAFEIO, 'άκυρο όριο ⇒ 3');
    assert.equal(apofasi({ energo: '1', oura: 4, orio: '-1', runsOn: GRAFEIO }), HOSTED, 'άκυρο όριο ⇒ 3');
  });

  test('το API απέτυχε (κενή / άκυρη ουρά) ⇒ πάντα RUNS_ON', () => {
    for (const oura of [undefined, null, '', 'null', 'NaN', '-4', '1e3', '4.5', {}]) {
      assert.equal(apofasi({ energo: '1', oura, runsOn: GRAFEIO }), GRAFEIO, String(oura));
    }
  });

  test('η έξοδος είναι πάντα έγκυρο JSON για το fromJSON του runs-on', () => {
    for (const p of PERIPTOSEIS) assert.doesNotThrow(() => JSON.parse(apofasi(p)), JSON.stringify(p));
    assert.equal(JSON.parse(HOSTED), 'ubuntu-latest');
  });
});

describe('ΥΠΟΔ-03: το job dromologisi στα workflows', () => {
  const meDromologisi = WORKFLOWS.filter(({ yml }) => jobs(yml).dromologisi);

  test('υπάρχει στα workflows των PR (Έλεγχοι PR, Έλεγχος παραγόμενων)', () => {
    assert.deepEqual(meDromologisi.map(w => w.f).sort(), ['elegxoi-pr.yml', 'elegxos-paragogo.yml']);
  });

  test('ασφάλεια: κανένα checkout / action / secret στο dromologisi· μόνο actions: read· ανενεργό χωρίς YPERXEILISI == 1', () => {
    for (const { f, yml } of meDromologisi) {
      const d = kodikas(jobs(yml).dromologisi);
      assert.doesNotMatch(d, /\buses:/, `${f}: κανένα action (ούτε checkout) στο dromologisi`);
      assert.doesNotMatch(d, /checkout/, `${f}: κανένα checkout`);
      assert.doesNotMatch(d, /secrets\./, `${f}: κανένα secret`);
      assert.doesNotMatch(d, /github\.event\.pull_request/, `${f}: κανένα δεδομένο του PR`);
      assert.match(d, /^ {4}if: vars\.YPERXEILISI == '1'\s*$/m, `${f}: ανενεργό από προεπιλογή`);
      assert.match(d, /^ {4}permissions:\n {6}actions: read\n {4}outputs:/m, `${f}: μόνο actions: read`);
      assert.match(d, /^ {4}timeout-minutes: 2$/m);
      assert.match(d, /^ {4}runs-on: \$\{\{ fromJSON\(vars\.RUNS_ON_LIGHT \|\| vars\.RUNS_ON \|\| '"ubuntu-latest"'\) \}\}/m);
      for (const g of jobs(yml).dromologisi.filter(x => /^\s+run:/.test(x))) assert.doesNotMatch(g, /\$\{\{/, `${f}: τιμές μόνο μέσω env`);
    }
  });

  test('ασφάλεια: κανένα job με needs.dromologisi δεν κρατά secrets Telegram / συντονιστή, ούτε είναι βαρύ ή ειδοποίηση', () => {
    let plithos = 0;
    for (const { f, yml } of WORKFLOWS) {
      for (const [id, grammes] of Object.entries(jobs(yml))) {
        const k = kodikas(grammes);
        if (!/needs\.dromologisi/.test(k)) continue;
        plithos++;
        assert.doesNotMatch(k, /secrets\.(TELEGRAM|SYNTONISTIS)/i, `${f}#${id}`);
        assert.doesNotMatch(k, /secrets\./, `${f}#${id}: κανένα secret σε δουλειά που αλλάζει runner`);
        assert.doesNotMatch(k, /RUNS_ON_HEAVY|RUNS_ON_LIGHT/, `${f}#${id}: τα βαριά και οι ειδοποιήσεις μένουν στο γραφείο`);
        assert.doesNotMatch(yml, /^\s+pull_request_target:/m, `${f}: τα pull_request_target δεν δρομολογούνται`);
        assert.match(k, /^ {4}needs: dromologisi$/m, `${f}#${id}`);
        assert.match(k, /^ {4}if: \$\{\{ !cancelled\(\) \}\}/m, `${f}#${id}: τρέχει και όταν το dromologisi είναι skipped`);
        assert.match(k, /^ {4}runs-on: \$\{\{ fromJSON\(needs\.dromologisi\.outputs\.runs_on \|\| vars\.RUNS_ON \|\| '"ubuntu-latest"'\) \}\}/m,
          `${f}#${id}: χωρίς απόφαση ⇒ RUNS_ON, όπως σήμερα`);
      }
    }
    assert.equal(plithos, 5, 'gitleaks, montela-public, syntaxi, dokimes, paragogo');
  });

  test('τα workflows με secrets ή pull_request_target δεν έχουν dromologisi και δεν αλλάζουν runner', () => {
    for (const { f, yml } of WORKFLOWS) {
      if (!/secrets\.|^\s+pull_request_target:/m.test(yml.split('\n').filter(g => !/^\s*#/.test(g)).join('\n'))) continue;
      assert.doesNotMatch(yml, /dromologisi/, f);
    }
  });

  const bash = vresBash();
  test('το bash του βήματος «Απόφαση runner» = apofasi() σε όλες τις περιπτώσεις', { skip: !bash && 'δεν βρέθηκε bash' }, () => {
    const fak = mkdtempSync(join(tmpdir(), 'dromologisi-'));
    try {
      // ένα bash για όλες τις περιπτώσεις, χωρίς subshell (στο Git Bash κάθε fork κοστίζει)· το script ορίζει ξανά όλες τις μεταβλητές του
      const q = v => `'${String(v ?? '').replace(/'/g, "'\\''")}'`;
      for (const { f, yml } of meDromologisi) {
        const skript = join(fak, 'apofasi.sh').replace(/\\/g, '/');
        writeFileSync(skript, bashApofasis(jobs(yml).dromologisi));
        const odigos = PERIPTOSEIS.map((p, i) => `{ GITHUB_OUTPUT=${q(join(fak, 'out' + i).replace(/\\/g, '/'))} ` +
          `ENERGO=${q(p.energo)} OURA=${q(p.oura)} ORIO=${q(p.orio)} RUNS_ON=${q(p.runsOn)}; : > "$GITHUB_OUTPUT"; . ${q(skript)}; } >/dev/null`).join('\n');
        const r = spawnSync(bash, ['--noprofile', '--norc', '-eo', 'pipefail', '-c', odigos], { encoding: 'utf8' });
        assert.equal(r.status, 0, `${f}: ${r.stderr}`);
        PERIPTOSEIS.forEach((p, i) => {
          const grammi = readFileSync(join(fak, 'out' + i), 'utf8').split(/\r?\n/).find(g => g.startsWith('runs_on='));
          assert.equal(grammi, `runs_on=${apofasi(p)}`, `${f} ${JSON.stringify(p)}`);
        });
      }
    } finally {
      rmSync(fak, { recursive: true, force: true });
    }
  });
});
