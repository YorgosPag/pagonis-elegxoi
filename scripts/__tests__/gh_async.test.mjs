// BOT-ΚΟΛΛΗΜΑ-01 (#576): ασύγχρονη εκτέλεση με όριο χρόνου. Τρέχει μόνο το ίδιο το node (καμία κλήση στο gh ή στο δίκτυο).
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { meNeesProspatheies, prosorinoSfalma, trexeAsync } from '../gh_async.mjs';

const NODE = process.execPath;

describe('trexeAsync', () => {
  test('έξοδος, stderr και κωδικός', async () => {
    const r = await trexeAsync(NODE, ['-e', 'process.stdout.write("ναι"); process.stderr.write("e"); process.exit(3)']);
    assert.deepEqual([r.status, r.stdout, r.stderr, r.error], [3, 'ναι', 'e', null]);
  });
  test('λήξη χρόνου ⇒ ETIMEDOUT και κλείσιμο, χωρίς να μπλοκάρει το νήμα', async () => {
    let xtypoi = 0;
    const t = setInterval(() => xtypoi++, 20);
    const arxi = Date.now();
    const r = await trexeAsync(NODE, ['-e', 'setTimeout(() => {}, 60000)'], { timeout: 400 });
    clearInterval(t);
    assert.equal(r.status, null);
    assert.equal(r.error.code, 'ETIMEDOUT');
    assert.ok(prosorinoSfalma(r.error.message));
    assert.ok(Date.now() - arxi < 10_000);
    assert.ok(xtypoi >= 5, `το νήμα έμεινε ελεύθερο (${xtypoi} χτύποι)`);
  });
  test('πρόγραμμα που δεν υπάρχει ⇒ error, όχι εξαίρεση', async () => {
    const r = await trexeAsync('den-yparxei-576', []);
    assert.equal(r.status, null);
    assert.ok(r.error);
  });
});

describe('meNeesProspatheies', () => {
  test('σταματά στην πρώτη επιτυχία ή σε οριστικό σφάλμα', async () => {
    const apotelesmata = [{ status: 1, stderr: 'HTTP 502' }, { status: 1, stderr: 'HTTP 404' }, { status: 0 }];
    let i = 0;
    const r = await meNeesProspatheies(() => apotelesmata[i++], [], {}, { perimene: async () => {} });
    assert.equal(r.stderr, 'HTTP 404');
    assert.equal(i, 2);
  });
});
