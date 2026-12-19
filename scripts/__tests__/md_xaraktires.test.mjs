import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('κανένα .md δεν έχει χαρακτήρες ελέγχου (π.χ. \\v από backtick στο PowerShell)', () => {
  const l = execFileSync('git', ['ls-files', '-z', '*.md'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  assert.ok(l.length > 0);
  const kaka = [];
  for (const f of l) {
    const k = execFileSync('node', ['-e', `const s=require('fs').readFileSync(process.argv[1],'utf8');console.log(/[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F]/.test(s))`, f], { encoding: 'utf8' }).trim();
    if (k === 'true') kaka.push(f);
  }
  assert.deepEqual(kaka, []);
});