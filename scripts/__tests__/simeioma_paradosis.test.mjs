// ADR-0013: στην αρχή της συνεδρίας του συντονιστή φαίνεται το τελευταίο σημείωμα παράδοσης, ή ότι λείπει.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { grammesSimeiomatos, vreSimeiomata } from '../synexeia_loridas.mjs';

const s = (onoma, ...d) => ({ onoma, allagi: new Date(...d) });
const tora = new Date(2026, 5, 10, 8, 0);
const teleftaia = l => grammesSimeiomatos(l, tora).at(-1);

test('σημερινό ή χθεσινό σημείωμα: δείχνει το πιο πρόσφατο', () => {
  assert.equal(teleftaia([s('π1.md', 2026, 5, 1), s('π3.md', 2026, 5, 9, 0, 1), s('π2.md', 2026, 5, 8)]), 'Ξεκίνα από αυτό: π3.md');
  assert.equal(teleftaia([s('π4.md', 2026, 5, 10, 7)]), 'Ξεκίνα από αυτό: π4.md');
});

test('κανένα ή παλιό σημείωμα: ΛΕΙΠΕΙ, με πόσες ημέρες πέρασαν (ημερολογιακές, όχι 24ωρα)', () => {
  assert.match(teleftaia([]), /^ΛΕΙΠΕΙ/);
  assert.match(teleftaia([s('π.md', 2026, 5, 8, 23, 59)]), /^ΛΕΙΠΕΙ πρόσφατο: .*π\.md, πριν από 2 ημέρες/);
});

/** Αντίγραφο του repo (μόνο scripts) με δικό του git, ρυθμίσεις και φάκελο _CLAUDE. */
function stise(t) {
  const d = mkdtempSync(join(tmpdir(), 'simeioma-'));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  const repo = join(d, 'repo'), claude = join(d, '_CLAUDE');
  mkdirSync(join(claude, 'ΕΛΕΓΧΟΙ'), { recursive: true });
  cpSync(fileURLToPath(new URL('..', import.meta.url)), join(repo, 'scripts'), { recursive: true, filter: f => !/__tests__|node_modules/.test(f) });
  const config = join(d, 'config.json');
  writeFileSync(config, JSON.stringify({ selida: 'x', erga: { x: { fakelos: join(claude, 'ΕΛΕΓΧΟΙ') } } }));
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { cwd: repo, stdio: 'pipe' });
  git('init', '-q', '-b', 'main'); git('commit', '-q', '--allow-empty', '-m', 'x');
  const trexe = () => spawnSync(process.execPath, [join(repo, 'scripts', 'synexeia_loridas.mjs'), 'B'],
    { cwd: repo, encoding: 'utf8', env: { ...process.env, PAGONIS_CONFIG: config, PATH: gitMono(d) } }).stdout;
  return { claude, git, trexe };
}
/** PATH μόνο με το git, ώστε το gh να μη ρωτηθεί ποτέ από το τεστ. */
function gitMono(d) {
  if (process.platform === 'win32') return process.env.PATH.split(';').filter(p => !/github cli/i.test(p)).join(';');
  const b = join(d, 'bin'); mkdirSync(b, { recursive: true });
  const git = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim();
  writeFileSync(join(b, 'git'), `#!/bin/sh\nexec "${git}" "$@"\n`, { mode: 0o755 });
  return b;
}

test('η εντολή: ο συντονιστής (main) βλέπει το σημείωμα, ένας κλάδος εργασίας όχι', t => {
  const { claude, git, trexe } = stise(t);
  assert.match(trexe(), /ΛΕΙΠΕΙ: δεν υπάρχει κανένα/);
  const f = join(claude, 'ΠΑΡΑΔΟΣΗ_ΣΥΝΤΟΝΙΣΤΗ_2026-06-10.md');
  writeFileSync(f, 'x'); writeFileSync(join(claude, 'ΑΛΛΟ.md'), 'x');
  assert.deepEqual(vreSimeiomata(claude).map(x => x.onoma.normalize('NFC')), ['ΠΑΡΑΔΟΣΗ_ΣΥΝΤΟΝΙΣΤΗ_2026-06-10.md']);
  assert.match(trexe(), /Ξεκίνα από αυτό: ΠΑΡΑΔΟΣΗ_ΣΥΝΤΟΝΙΣΤΗ_2026-06-10\.md/);
  utimesSync(f, new Date(2020, 0, 1), new Date(2020, 0, 1));
  assert.match(trexe(), /ΛΕΙΠΕΙ πρόσφατο/);
  git('checkout', '-q', '-b', 'claude/x');
  assert.doesNotMatch(trexe(), /Σημείωμα παράδοσης/);
});
