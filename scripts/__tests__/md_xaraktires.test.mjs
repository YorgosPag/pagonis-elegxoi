import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const XARAKTIRES_ELEGXOU = /[\x00-\x08\x0B\x0C\x0E-\x1F]/;

test('κανένα .md δεν έχει χαρακτήρες ελέγχου (π.χ. \\v από backtick στο PowerShell)', () => {
  const l = execFileSync('git', ['ls-files', '-z', '*.md'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  assert.ok(l.length > 0);
  const kaka = l.filter(f => XARAKTIRES_ELEGXOU.test(readFileSync(f, 'utf8')));
  assert.deepEqual(kaka, []);
});
