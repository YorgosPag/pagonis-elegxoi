// ΚΑΤΑΣΤ-ΦΑΚ-01 (#577): ο φάκελος κατάστασης ΠΟΤΕ δεν γίνεται ο τρέχων φάκελος ('.') όταν λείπει το LOCALAPPDATA.
import assert from 'node:assert/strict';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { fakelosKatastasis } from '../fakelos_katastasis.mjs';

const PALIO = {};
const METAVLITES = ['LOCALAPPDATA', 'XDG_STATE_HOME'];

beforeEach(() => {
  for (const m of METAVLITES) { PALIO[m] = process.env[m]; delete process.env[m]; }
});

afterEach(() => {
  for (const m of METAVLITES) {
    if (PALIO[m] === undefined) delete process.env[m]; else process.env[m] = PALIO[m];
  }
});

describe('#577: fakelosKatastasis', () => {
  test('με LOCALAPPDATA: %LOCALAPPDATA%\\Pagonis', () => {
    process.env.LOCALAPPDATA = 'C:\\Users\\giorgos\\AppData\\Local';
    assert.equal(fakelosKatastasis(), join('C:\\Users\\giorgos\\AppData\\Local', 'Pagonis'));
    assert.equal(fakelosKatastasis('lorides'), join('C:\\Users\\giorgos\\AppData\\Local', 'Pagonis', 'lorides'));
  });

  test('χωρίς LOCALAPPDATA, με XDG_STATE_HOME: $XDG_STATE_HOME/pagonis', () => {
    process.env.XDG_STATE_HOME = '/home/xristis/.state';
    assert.equal(fakelosKatastasis(), join('/home/xristis/.state', 'pagonis'));
    assert.equal(fakelosKatastasis('lorides'), join('/home/xristis/.state', 'pagonis', 'lorides'));
  });

  test('χωρίς LOCALAPPDATA και χωρίς XDG_STATE_HOME: ~/.local/state/pagonis (ΠΟΤΕ το τρέχον φάκελο)', () => {
    const f = fakelosKatastasis();
    assert.equal(f, join(homedir(), '.local', 'state', 'pagonis'));
    assert.notEqual(f, 'Pagonis');
    assert.ok(!f.startsWith('.'), `δεν πρέπει να είναι σχετική διαδρομή: ${f}`);
  });

  test('το LOCALAPPDATA υπερισχύει του XDG_STATE_HOME', () => {
    process.env.LOCALAPPDATA = 'C:\\AppData';
    process.env.XDG_STATE_HOME = '/home/xristis/.state';
    assert.equal(fakelosKatastasis(), join('C:\\AppData', 'Pagonis'));
  });
});
