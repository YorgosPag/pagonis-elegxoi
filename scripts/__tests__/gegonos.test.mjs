// ΓΕΓ-01 (#101): το workflow «Ειδοποίηση συντονιστή» ξυπνά τον συντονιστή μόνο με γεγονός, με τους κανόνες ασφαλείας
// του repository (κανένα checkout, κανένα action, καμία άδεια, κλειδί μόνο από secret, δεδομένα γεγονότος μόνο μέσω env).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';

const yml = readFileSync(new URL('../../.github/workflows/syntonistis.yml', import.meta.url), 'utf8');
const kodikas = yml.split('\n').filter(g => !g.trimStart().startsWith('#')).join('\n');
const run = kodikas.slice(kodikas.indexOf('run: |'));

describe('ΓΕΓ-01: ειδοποίηση συντονιστή μόνο με γεγονός', () => {
  test('γεγονότα: τέλος του «Έλεγχοι PR» και ετικέτα σε εισιτήριο· κανένα ρολόι', () => {
    assert.match(kodikas, /^ {2}workflow_run:\n {4}workflows: \["Έλεγχοι PR"\]\n {4}types: \[completed\]$/m);
    assert.match(kodikas, /^ {2}issues:\n {4}types: \[labeled\]$/m);
    assert.doesNotMatch(kodikas, /schedule:|cron:/);
  });

  test('μόνο πράσινο PR, μόνο ετικέτες λωρίδας / ερώτησης, όχι ήδη εγκεκριμένες δουλειές', () => {
    assert.match(kodikas, /github\.event\.workflow_run\.conclusion == 'success'/);
    assert.match(kodikas, /github\.event\.workflow_run\.event == 'pull_request'/);
    assert.match(kodikas, /fromJSON\('\["erotisi-loridas","lorida-a","lorida-b"\]'\), github\.event\.label\.name\)/);
    assert.match(kodikas, /!contains\(github\.event\.issue\.labels\.\*\.name, 'egkekrimeni-doulia'\)/);
  });

  test('ασφάλεια: καμία άδεια, κανένα checkout / action, κλειδί μόνο από secret', () => {
    assert.match(kodikas, /^permissions: \{\}$/m);
    assert.doesNotMatch(kodikas, /uses:|actions\/checkout|pull_request_target/);
    assert.match(kodikas, /TOKEN: \$\{\{ secrets\.SYNTONISTIS_TOKEN \}\}/);
    assert.doesNotMatch(kodikas, /sk-ant-/, 'ποτέ κλειδί μέσα στο αρχείο');
  });

  test('η εντολή δεν έχει εκφράσεις ${{ }}: τα δεδομένα του γεγονότος περνούν μόνο μέσω env', () => {
    assert.doesNotMatch(run, /\$\{\{/);
    assert.match(run, /if \[ -z "\$TOKEN" \]; then .*exit 0; fi/);
  });

  test('το κείμενο προς τον συντονιστή έχει μόνο τις 4 δεκτές μορφές με αριθμό', () => {
    assert.match(run, /"repo=pagonis-elegxoi pr="\[0-9\]\*\|"repo=pagonis-bim pr="\[0-9\]\*/);
    assert.match(run, /routines\/trig_01CiaSkAkDPrJ8c9uF7p3Grg\/fire/);
  });
});
