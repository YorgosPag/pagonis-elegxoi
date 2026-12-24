// ΚΑΤΑΣΤ-ΦΑΚ-01 (#577): η διαδρομή κατάστασης ΠΟΤΕ δεν γίνεται ο τρέχων φάκελος ('.'), ακόμη κι όταν λείπει το LOCALAPPDATA.
import assert from 'node:assert/strict';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fakelosPagonis, rizaKatastasis } from '../fakelos_katastasis.mjs';

function meRythmiseis(rythmiseis, t) {
  const palies = { LOCALAPPDATA: process.env.LOCALAPPDATA, XDG_STATE_HOME: process.env.XDG_STATE_HOME };
  try {
    for (const k of ['LOCALAPPDATA', 'XDG_STATE_HOME']) {
      if (rythmiseis[k] === undefined) delete process.env[k]; else process.env[k] = rythmiseis[k];
    }
    t();
  } finally {
    for (const k of ['LOCALAPPDATA', 'XDG_STATE_HOME']) {
      if (palies[k] === undefined) delete process.env[k]; else process.env[k] = palies[k];
    }
  }
}

test('rizaKatastasis: LOCALAPPDATA (Windows) πρώτο', () => {
  meRythmiseis({ LOCALAPPDATA: 'C:\\Users\\giorgos\\AppData\\Local', XDG_STATE_HOME: '/home/giorgos/.state' }, () => {
    assert.equal(rizaKatastasis(), 'C:\\Users\\giorgos\\AppData\\Local');
  });
});

test('rizaKatastasis: χωρίς LOCALAPPDATA, με XDG_STATE_HOME (Linux/cloud)', () => {
  meRythmiseis({ LOCALAPPDATA: undefined, XDG_STATE_HOME: '/home/giorgos/.state' }, () => {
    assert.equal(rizaKatastasis(), '/home/giorgos/.state');
  });
});

test('rizaKatastasis: χωρίς LOCALAPPDATA και χωρίς XDG_STATE_HOME ⇒ ~/.local/state (ΠΟΤΕ ο τρέχων φάκελος)', () => {
  meRythmiseis({ LOCALAPPDATA: undefined, XDG_STATE_HOME: undefined }, () => {
    assert.equal(rizaKatastasis(), join(homedir(), '.local', 'state'));
    assert.notEqual(rizaKatastasis(), '.');
  });
});

test('fakelosPagonis: φάκελος «Pagonis» μέσα στη ρίζα κατάστασης, με υποδιαδρομές', () => {
  meRythmiseis({ LOCALAPPDATA: undefined, XDG_STATE_HOME: '/home/giorgos/.state' }, () => {
    assert.equal(fakelosPagonis(), join('/home/giorgos/.state', 'Pagonis'));
    assert.equal(fakelosPagonis('lorides'), join('/home/giorgos/.state', 'Pagonis', 'lorides'));
  });
});
