// BOT-ΚΟΛΛΗΜΑ-01 (#576): σταμάτημα του bot από την κλειδαριά (αρχείο PID). Ψεύτικα διάβασμα / γραμμή / κλείσιμο:
// ποτέ το ζωντανό bot, καμία πραγματική διεργασία.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { stamatiseBot } from '../bot_stamatima.mjs';

const KL = 'C:/x/egkriseis_telegram.lock';
const pseytiko = ({ periexomeno = '6236', grammi = 'C:\\node.exe C:\\pagonis-elegxoi\\scripts\\egkriseis_telegram.mjs', kleise = true } = {}) => {
  const kleistikan = [], svistikan = [];
  const ep = {
    diavase: () => { if (periexomeno === null) throw new Error('ENOENT'); return periexomeno; },
    grammi: () => grammi,
    kleise: pid => { kleistikan.push(pid); return kleise; },
    sbise: f => svistikan.push(f),
  };
  return { ep, kleistikan, svistikan };
};

describe('stamatiseBot', () => {
  test('ο PID είναι το bot ⇒ κλείνει το δέντρο και σβήνει την κλειδαριά', () => {
    const p = pseytiko();
    const r = stamatiseBot(KL, p.ep);
    assert.deepEqual([r.stamatise, r.pid], [true, 6236]);
    assert.deepEqual(p.kleistikan, [6236]);
    assert.deepEqual(p.svistikan, [KL]);
  });
  test('ο PID είναι άλλη διεργασία (ξαναχρησιμοποιήθηκε) ⇒ ΔΕΝ την κλείνει', () => {
    const p = pseytiko({ grammi: 'C:\\Windows\\explorer.exe' });
    const r = stamatiseBot(KL, p.ep);
    assert.equal(r.stamatise, false);
    assert.deepEqual(p.kleistikan, []);
    assert.deepEqual(p.svistikan, []);
  });
  test('η διεργασία δεν υπάρχει ⇒ σβήνει μόνο την παλιά κλειδαριά', () => {
    const p = pseytiko({ grammi: '' });
    assert.equal(stamatiseBot(KL, p.ep).stamatise, false);
    assert.deepEqual(p.kleistikan, []);
    assert.deepEqual(p.svistikan, [KL]);
  });
  test('χωρίς κλειδαριά ή με σκουπίδια ⇒ τίποτα', () => {
    for (const periexomeno of [null, '', 'abc', '-3']) {
      const p = pseytiko({ periexomeno });
      assert.equal(stamatiseBot(KL, p.ep).pid, 0);
      assert.deepEqual(p.kleistikan, []);
    }
  });
  test('αποτυχία του κλεισίματος ⇒ η κλειδαριά μένει', () => {
    const p = pseytiko({ kleise: false });
    assert.equal(stamatiseBot(KL, p.ep).stamatise, false);
    assert.deepEqual(p.svistikan, []);
  });
});
