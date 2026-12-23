import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { apantisi, GRAMMES, isyxi } from '../isyxes_entoles.mjs';

const RIZA = join(import.meta.dirname, '..', '..');

test('τεστ, build και git log κόβονται στις τελευταίες 80 γραμμές', () => {
  for (const e of ['node --test scripts/__tests__/a.test.mjs', 'npm test', 'npm run build', 'npx playwright test', 'git log --oneline']) {
    const n = isyxi(e);
    assert.ok(n, e);
    assert.match(n, /\| tail -n 80; \(exit \$\{PIPESTATUS\[0\]\}\)$/);
    assert.ok(n.includes(`( ${e} )`), e);
  }
  assert.equal(GRAMMES, 80);
});

test('άλλες εντολές μένουν όπως είναι', () => {
  for (const e of ['ls', 'git status', 'node scripts/lorides.mjs pr Β', 'gh pr view 3', '', null]) assert.equal(isyxi(e), null, String(e));
});

test('ήδη κομμένη, ανακατευθυνόμενη ή σύνθετη εντολή δεν πειράζεται', () => {
  for (const e of ['node --test x | tail -5', 'npm test > /tmp/t.log', 'node --test x 2>&1', 'git log -n 5', 'git log -3', 'cd x && node --test', 'cd /c/x && npm test', 'cat <<EOF\nnpm test\nEOF']) assert.equal(isyxi(e), null, e);
});

test('το hook αλλάζει μόνο Bash στο προσκήνιο και δεν δίνει άδεια', () => {
  const r = apantisi({ tool_name: 'Bash', tool_input: { command: 'npm test', description: 'τεστ' } });
  assert.equal(r.hookSpecificOutput.hookEventName, 'PreToolUse');
  assert.equal(r.hookSpecificOutput.updatedInput.description, 'τεστ');
  assert.equal(r.hookSpecificOutput.permissionDecision, undefined);
  assert.equal(apantisi({ tool_name: 'Bash', tool_input: { command: 'npm test', run_in_background: true } }), null);
  assert.equal(apantisi({ tool_name: 'PowerShell', tool_input: { command: 'npm test' } }), null);
  assert.equal(apantisi({}), null);
});

const bash = spawnSync('bash', ['-c', 'echo ok']).status === 0;

test('η κομμένη εντολή κρατά τον κωδικό εξόδου και τις τελευταίες γραμμές', { skip: !bash && 'χωρίς bash' }, () => {
  // Χτίζουμε την περιτύλιξη με ψεύτικη «θορυβώδη» εντολή, για να μη τρέξει αληθινό τεστ.
  const ent = (s) => isyxi(`git log --x`).replace('git log --x', s);
  const r = spawnSync('bash', ['-c', ent('seq 1 200; exit 3')], { encoding: 'utf8' });
  assert.equal(r.status, 3);
  const g = r.stdout.trim().split('\n');
  assert.equal(g.length, 80);
  assert.equal(g.at(-1), '200');
  assert.equal(spawnSync('bash', ['-c', ent('echo καλά')], { encoding: 'utf8' }).status, 0);
});

test('το .claude/settings.json καλεί το hook στο PreToolUse με matcher Bash', () => {
  const s = JSON.parse(readFileSync(join(RIZA, '.claude', 'settings.json'), 'utf8'));
  const k = s.hooks.PreToolUse.find((h) => h.matcher === 'Bash');
  assert.ok(k, 'λείπει το PreToolUse με matcher Bash');
  assert.ok(k.hooks.some((h) => h.command.includes('scripts/isyxes_entoles.mjs')));
});

test('το hook από τη γραμμή εντολών γράφει JSON και βγαίνει με 0', () => {
  const r = spawnSync(process.execPath, [join(RIZA, 'scripts', 'isyxes_entoles.mjs')], { input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'npm test' } }), encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(JSON.parse(r.stdout).hookSpecificOutput.updatedInput.command, /tail -n 80/);
  const k = spawnSync(process.execPath, [join(RIZA, 'scripts', 'isyxes_entoles.mjs')], { input: 'όχι json', encoding: 'utf8' });
  assert.equal(k.status, 0);
  assert.equal(k.stdout, '');
});
