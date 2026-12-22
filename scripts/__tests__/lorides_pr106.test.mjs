// #106: η λωρίδα Α έβλεπε «κανένα ανοιχτό PR» (φίλτρο κλάδου claude/…) και το synexeia_loridas.mjs κολλούσε σε top-level await.
// Ψεύτικο gh, καμία κλήση δικτύου.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ghLoridas } from '../lorides.mjs';

const SC = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('ghLoridas.anoixtaPR (#106)', () => {
  test('το PR με κλάδο claude/… (pagonis-bim #127) φαίνεται· το πρόχειρο όχι· οι κλήσεις περνούν από το ψεύτικο gh', () => {
    const kliseis = [];
    const trexe = (cmd, args) => {
      const p = args.at(-1);
      kliseis.push(p);
      let out = {};
      if (p.endsWith('/pulls?state=open&per_page=100')) {
        out = [{ number: 127, title: 'ΛΙΜ-01', head: { ref: 'claude/lim-01-k105' } }, { number: 128, draft: true, head: { ref: 'claude/y' } }];
      } else if (p.endsWith('/pulls/127')) {
        out = { number: 127, state: 'open', merged: false, labels: [{ name: 'anamoni-egkrisis' }, { name: 'apo-claude' }], head: { sha: 'abc', ref: 'claude/lim-01-k105' }, user: { login: 'YorgosPag' } };
      } else if (/comments|reviews/.test(p)) out = [[]];
      return { status: 0, stdout: JSON.stringify(out) };
    };
    const pr = ghLoridas('Α', trexe).anoixtaPR();
    assert.deepEqual(pr.map(p => [p.n, p.klados]), [[127, 'claude/lim-01-k105']]);
    assert.equal(typeof pr[0].grammi, 'string');
    // + η λίστα των ανοιχτών PR του pagonis-elegxoi (θέματα 3D της Α, 21/12/2026)· τα PR χωρίς σήμανση lorida-a εκεί δεν διαβάζονται
    assert.ok(kliseis.every(k => k.startsWith('repos/YorgosPag/pagonis-bim/') || k === 'repos/YorgosPag/pagonis-elegxoi/pulls?state=open&per_page=100'), kliseis.join(' | '));
  });
});

describe('synexeia_loridas.mjs ως κύριο πρόγραμμα (#106)', () => {
  test('δεν έχει top-level await', () => {
    const kodikas = readFileSync(join(SC, 'synexeia_loridas.mjs'), 'utf8');
    assert.doesNotMatch(kodikas, /^\s*(const|let|var)?[^\n/]*\bawait\s+import\(/m);
  });
  test('τελειώνει χωρίς «unsettled top-level await» (gh απών από το PATH ⇒ μία γραμμή σφάλματος)', () => {
    const keno = mkdtempSync(join(tmpdir(), 'pr106-'));
    const r = spawnSync(process.execPath, [join(SC, 'synexeia_loridas.mjs'), 'Α'], {
      encoding: 'utf8', timeout: 60_000, env: { ...process.env, PATH: keno, Path: keno },
    });
    assert.doesNotMatch(r.stderr, /unsettled/i);
    assert.match(r.stdout, /Ανοιχτά PR της λωρίδας/);
    assert.equal(r.status, 0);
  });
});
