// ΡΟΗ-03-ΕΦΙΚΤΟ (#654): το Stop και η anamoni δείχνουν ως εφικτή μόνο δουλειά που μπορεί να κάνει Η ΣΥΝΕΔΡΙΑ που ρωτά.
// Ψεύτικο gh (καμία κλήση δικτύου)· αληθινό git μόνο σε προσωρινό φάκελο.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { allagi, apofasiStop, dikiAnalipsi, eikona, douliesSynedrias, eikonaSynedrias, ergoLoridas, ghLoridas, prSynedrias, synedria } from '../lorides.mjs';

const TORA = Date.parse('2026-12-24T20:00:00Z');
const sx = body => [{ body, author_association: 'OWNER', created_at: '2026-12-24T19:00:00Z' }];
const issue = (number, extra = {}) => ({ number, title: `Εισιτήριο ${number}`, html_url: `u${number}`, assignees: [], labels: [], ...extra });
const gh = sxolia => ghLoridas('Β', (cmd, args) => {
  const p = args.at(-1), n = /issues\/(\d+)\/comments/.exec(p)?.[1];
  const out = n ? sxolia[n] || [] : /\/issues\?state=open/.test(p) ? [issue(10), issue(11), issue(12, { assignees: [{ login: 'x' }] }), issue(13)] : [];
  return { status: 0, stdout: JSON.stringify(out) };
});
const SXOLIA = { 10: sx('πήρα το #10. Κλάδος `claude/alla-10`.'), 11: sx('πήρα το #11') };
const ns = d => d.map(x => x.n);
const syn = (...a) => { const { kladoi, ...r } = synedria(...a); return r; };   // το kladoi έχει δικό του τεστ (εισιτήριο 742)

describe('1. εισιτήρια: πιασμένα από άλλους όχι, δικά της και ελεύθερα ναι', () => {
  test('ανάληψη ή ανάθεση ⇒ όχι εφικτό για άλλη συνεδρία', () => {
    assert.deepEqual(ns(gh(SXOLIA).efiktes({ klados: 'claude/kati-99', tora: TORA })), [13]);
    assert.deepEqual(ns(gh(SXOLIA).efiktes({ klados: null, tora: TORA })), [13], 'άγνωστος κλάδος: η ανάληψη μετρά');
  });

  test('η συνεδρία που το ανέλαβε το βλέπει ακόμη, ώστε να μη σταματήσει στη μέση', () => {
    assert.deepEqual(ns(gh(SXOLIA).efiktes({ klados: 'claude/alla-10', tora: TORA })), [10, 13]);
    assert.deepEqual(ns(gh(SXOLIA).efiktes({ klados: 'claude/kati-11', tora: TORA })), [11, 13]);
  });

  test('dikiAnalipsi: μετρά ο κλάδος του σχολίου, αλλιώς ο ακριβής αριθμός· ποτέ main ή αποσπασμένο HEAD', () => {
    assert.equal(dikiAnalipsi('πήρα το #10. Κλάδος claude/alla-10.', 10, 'claude/alla-10'), true, 'τελεία μετά τον κλάδο');
    assert.equal(dikiAnalipsi('πήρα το #10. Κλάδος `claude/alla-10`', 10, 'claude/diko-10'), false, 'ίδιος αριθμός, άλλος κλάδος');
    assert.equal(dikiAnalipsi('πήρα το #10', 10, 'claude/x-10b'), true);
    assert.equal(dikiAnalipsi('πήρα το #10', 10, 'claude/x-110'), false);
    for (const k of ['main', 'HEAD', null]) assert.equal(dikiAnalipsi('πήρα το #10', 10, k), false);
  });
});

describe('2. ΑΛΛΑΓΕΣ σε PR: μόνο για τη συνεδρία που κρατά τον κλάδο', () => {
  const PR = [{ n: 50, klados: 'claude/a', grammi: 'ΑΛΛΑΓΕΣ sha=x' }, { n: 51, klados: 'claude/b', grammi: 'ΕΝΤΟΛΗ y' }, { n: 52, klados: 'claude/c', grammi: 'ΑΝΑΜΟΝΗ' }];
  const ergo = klados => ergoLoridas({ seira: '', L: 'Β', pr: prSynedrias(PR, { klados }) });

  test('Stop: στον κλάδο του ⇒ δουλειά· σε άλλον ⇒ σταματά· όλα μετράνε στο όριο', () => {
    assert.deepEqual(ergo('claude/a').ti, ['PR #50 ΑΛΛΑΓΕΣ sha=x']);
    assert.equal(apofasiStop({ L: 'Β', seira: '', ergo: ergo('claude/a'), tora: TORA }).exodos.decision, 'block');
    assert.equal(apofasiStop({ L: 'Β', seira: '', ergo: ergo('claude/z'), tora: TORA }).exodos, null);
    assert.equal(ergo('claude/z').metrisima, 3);
    assert.equal(ergo(null).ti.length, 2, 'άγνωστος κλάδος: όπως πριν');
  });

  test('anamoni: νέες ΑΛΛΑΓΕΣ σε PR άλλης συνεδρίας δεν είναι γεγονός· το κλείσιμό του είναι (ελευθερώνει θέση)', () => {
    const eik = (pr, klados) => eikona({ seira: '', L: 'Β', pr: prSynedrias(pr, { klados }) });
    const prin = [{ ...PR[0], grammi: 'ΑΝΑΜΟΝΗ' }];
    assert.equal(allagi(eik(prin, 'claude/z'), eik([PR[0]], 'claude/z'), 'o/r'), null);
    assert.match(allagi(eik(prin, 'claude/a'), eik([PR[0]], 'claude/a'), 'o/r'), /ΑΛΛΑΓΕΣ/);
    assert.match(allagi(eik(prin, 'claude/z'), eik([], 'claude/z'), 'o/r'), /έκλεισε/);
  });
});

describe('3. συντονιστής: κύριος φάκελος στο main, όχι worktree', () => {
  test('δεν του ζητείται υλοποίηση, μόνο απάντηση ερώτησης', () => {
    const vasi = { seira: '', L: 'Β', syntonistis: true, doulies: [{ n: 13, titlos: 't' }], pr: [{ n: 50, klados: 'claude/a', grammi: 'ΑΛΛΑΓΕΣ' }] };
    const e = ergoLoridas(vasi);
    assert.equal(e.efikto, false);
    assert.match(e.logos, /συντονιστή/);
    assert.deepEqual(ergoLoridas({ ...vasi, erotiseis: [{ n: 7, eidos: 'APANTISI' }] }).ti, ['ΑΠΑΝΤΗΣΗ #7']);
  });

  test('synedria σε αληθινό git: κύριος στο main, υποφάκελος, worktree, άλλος κλάδος, εκτός git', () => {
    const riza = mkdtempSync(join(tmpdir(), 'efikto654-')), kyrios = join(riza, 'k'), wt = join(riza, 'w');
    const git = (...a) => execFileSync('git', ['-C', kyrios, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { stdio: 'pipe', windowsHide: true });
    try {
      execFileSync('git', ['init', '-q', '-b', 'main', kyrios], { windowsHide: true });
      git('commit', '-q', '--allow-empty', '-m', 'x', '--no-gpg-sign');
      assert.deepEqual(syn('Β', kyrios), { klados: 'main', syntonistis: true });
      assert.equal(synedria('Α', kyrios).syntonistis, false, 'στο pagonis-bim δεν ισχύει');
      git('worktree', 'add', '-q', '-b', 'claude/x', wt);
      assert.deepEqual(syn('Β', wt), { klados: 'claude/x', syntonistis: false });
      git('checkout', '-q', '-b', 'claude/y');
      assert.deepEqual(syn('Β', kyrios), { klados: 'claude/y', syntonistis: false });
      execFileSync('git', ['-C', wt, 'checkout', '-q', 'main'], { stdio: 'pipe', windowsHide: true });
      assert.deepEqual(syn('Β', wt), { klados: 'main', syntonistis: false }, 'worktree στο main: λωρίδα που ξεκινά');
      assert.deepEqual(syn('Β', join(riza, 'den-yparxei')), { klados: null, syntonistis: false });
    } finally { rmSync(riza, { recursive: true, force: true }); }
  });
});

describe('4. εισιτήριο 742: ΑΛΛΑΓΕΣ σε PR χωρίς ανοιχτό worktree μένουν εφικτές· η anamoni του συντονιστή δεν παίρνει νέα δουλειά', () => {
  const PR = [{ n: 50, klados: 'claude/a', grammi: 'ΑΛΛΑΓΕΣ sha=x' }];
  const ti = (klados, kladoi) => ergoLoridas({ seira: '', L: 'Β', pr: prSynedrias(PR, { klados, kladoi }) }).ti;

  test('κλάδος σε άλλο worktree ⇒ δεν φαίνεται· σε κανένα ⇒ φαίνεται· άγνωστη λίστα ⇒ όπως πριν', () => {
    assert.deepEqual(ti('claude/z', ['claude/a', 'claude/z']), []);
    assert.deepEqual(ti('claude/z', ['claude/z']), ['PR #50 ΑΛΛΑΓΕΣ sha=x']);
    assert.deepEqual(ti('claude/z', null), []);
    assert.deepEqual(ti('claude/a', ['claude/a']), ['PR #50 ΑΛΛΑΓΕΣ sha=x']);
  });

  test('synedria σε αληθινό git: kladoi από τα worktrees· εκτός git ⇒ null', () => {
    const riza = mkdtempSync(join(tmpdir(), 'efikto742-')), kyrios = join(riza, 'k'), wt = join(riza, 'w');
    const git = (...a) => execFileSync('git', ['-C', kyrios, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { stdio: 'pipe', windowsHide: true });
    try {
      execFileSync('git', ['init', '-q', '-b', 'main', kyrios], { windowsHide: true });
      git('commit', '-q', '--allow-empty', '-m', 'x', '--no-gpg-sign');
      git('worktree', 'add', '-q', '-b', 'claude/x', wt);
      assert.deepEqual([...synedria('Β', wt).kladoi].sort(), ['claude/x', 'main']);
      assert.equal(synedria('Β', join(riza, 'den-yparxei')).kladoi, null);
    } finally { rmSync(riza, { recursive: true, force: true }); }
  });

  test('συντονιστής: ΑΛΛΑΓΕΣ σε PR χωρίς worktree μένει ΑΝΑΜΟΝΗ (και στην anamoni)', () => {
    assert.deepEqual(ti('main', ['main']).length, 1, 'λωρίδα στο main (όχι συντονιστής): εφικτό');
    assert.equal(prSynedrias(PR, { klados: 'main', syntonistis: true, kladoi: ['main'] })[0].grammi, 'ΑΝΑΜΟΝΗ');
    const g = { anoixtaPR: () => PR, erotiseis: () => [], efiktes: () => [{ n: 13, titlos: 't', url: 'u' }], themata: () => [] };
    const e = syn => eikonaSynedrias({ gh: g, syn, seira: '', L: 'Β' });
    const s = { klados: 'main', kladoi: ['main'] };
    assert.deepEqual(Object.values(e({ ...s, syntonistis: true }).pr), ['ΑΝΑΜΟΝΗ']);
    assert.equal(e({ ...s, syntonistis: true }).egkekrimenes.length, 0, 'συντονιστής: καμία δουλειά εισιτηρίου');
    assert.equal(e({ ...s, syntonistis: false }).egkekrimenes.length, 1);
  });

  test('συντονιστής: καμία δουλειά εισιτηρίου (Stop και anamoni)· λωρίδα ⇒ τα εισιτήρια', () => {
    const g = { efiktes: () => [{ n: 13 }], themata: () => [{ n: 14 }] };
    assert.deepEqual(douliesSynedrias(g, { syntonistis: true }), []);
    assert.deepEqual(douliesSynedrias(g, { syntonistis: false }).map(d => d.n), [13, 14]);
  });
});
