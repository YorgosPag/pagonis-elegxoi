// ΠΥΛΗ-05: νέο μήνυμα «έτοιμο για έγκριση» όταν μπαίνει η ετικέτα elegxthike-claude. Ψεύτικο GitHub REST και ψεύτικο Telegram
// (τοπικός HTTP server)· καμία κλήση στα πραγματικά.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { after, before, beforeEach, describe, test } from 'node:test';
import { ERGASIA_TELEGRAM, ETIKETES, REPO, koumpi } from '../egkriseis_koina.mjs';
import { kyrio, simadi } from '../telegram_pr_minima.mjs';

const SHA = 'a'.repeat(40), SHA2 = 'b'.repeat(40);
const PRASINOI = [
  { name: 'dokimes', status: 'completed', conclusion: 'success' },
  { name: ERGASIA_TELEGRAM, status: 'in_progress', conclusion: null },
];
let server, vasi, pr, checkRuns, sxolia, minimata, kliseis, sfalma, stoCheckRuns;

before(async () => {
  server = createServer((req, res) => {
    let s = '';
    req.on('data', c => { s += c; });
    req.on('end', () => {
      const url = new URL(req.url, 'http://x'), p = url.pathname, soma = s ? JSON.parse(s) : null;
      kliseis.push(`${req.method} ${p}`);
      const dose = (j, kodikos = 200) => { res.statusCode = kodikos; res.end(JSON.stringify(j)); };
      if (sfalma?.(req.method, p)) return dose({}, 500);
      if (p.endsWith('/sendMessage')) { minimata.push(soma); return dose({ ok: true, result: true }); }
      if (p.includes('/check-runs')) { const c = checkRuns; stoCheckRuns?.(); return dose({ check_runs: c }); }
      if (/\/pulls\/7$/.test(p)) return dose(pr);
      if (/\/issues\/7\/comments$/.test(p)) {
        if (req.method === 'POST') { sxolia.push({ user: { login: 'github-actions[bot]' }, body: soma.body }); return dose({}, 201); }
        const ana = Number(url.searchParams.get('per_page')), selida = Number(url.searchParams.get('page'));
        return dose(sxolia.slice((selida - 1) * ana, selida * ana));
      }
      return dose({}, 404);
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  vasi = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => {
  pr = {
    state: 'open', draft: false, title: 'Δοκιμή <β>', html_url: 'https://github.com/x/y/pull/7', head: { sha: SHA },
    body: 'Closes #3\n\n## Τι άλλαξε\nΝέο μήνυμα.\n\n## Δοκιμές\nόλες', labels: [{ name: ETIKETES.anamoni }, { name: ETIKETES.elegxthike }],
  };
  checkRuns = PRASINOI; sxolia = []; minimata = []; kliseis = []; sfalma = null; stoCheckRuns = null; grammes = [];
});

let grammes;   // ΤΕΣΤ-NODE-01 (#91): συλλέκτης αντί για stdout (= κανάλι αναφορών του node --test)
const labeled = (o = {}) => kyrio({
  ENERGEIA: 'labeled', ETIKETA: ETIKETES.elegxthike, PR_NUMBER: '7', PR_SHA: SHA, PR_TITLE: 'παλιός τίτλος', PR_URL: 'x', PR_BODY: '',
  GITHUB_REPOSITORY: REPO, GITHUB_TOKEN: 't', GITHUB_API_URL: vasi, TELEGRAM_API: vasi,
  TELEGRAM_EGKRISI_TOKEN: 'ΨΕΥΤΙΚΟ', TELEGRAM_EGKRISI_CHAT_ID: '111', ANAMONI_ELEGXON_S: '0', BIMA_S: '0', ...o,
}, { log: m => grammes.push(m) });
const xorisKoumpi = giati => {
  assert.equal(minimata.length, 1, 'ποτέ σιωπηλά');
  assert.equal(minimata[0].reply_markup, undefined);
  assert.match(minimata[0].text, /δεν είναι έτοιμο για έγκριση/);
  assert.match(minimata[0].text, giati);
};

describe('ΠΥΛΗ-05: labeled → μήνυμα «έτοιμο για έγκριση»', () => {
  test('elegxthike-claude → ΕΝΑ μήνυμα με κουμπιά για την έκδοση που ελέγχθηκε, και ίχνος στο PR', async () => {
    assert.equal(await labeled(), 'etoimo');
    assert.equal(minimata.length, 1);
    const { text, reply_markup: k, chat_id: chat } = minimata[0];
    assert.equal(chat, '111');
    assert.match(text, /^🔎 <b>PR #7: αναμένεται έλεγχος Claude<\/b>\n<b>Δοκιμή &lt;β&gt;<\/b>\nΕισιτήριο: #3\n\nΝέο μήνυμα\.\n/);
    assert.match(text, /<code>aaaaaaa<\/code>\nΈλεγχοι: ✅ όλοι πράσινοι \(1\)/);
    assert.deepEqual(k.inline_keyboard[0].map(b => b.callback_data), [koumpi('e', 7, SHA), koumpi('a', 7, SHA)]);
    assert.equal(sxolia.length, 1);
    assert.ok(sxolia[0].body.includes(simadi(SHA, true)));
  });

  test('pagonis-bim → κουμπιά με τον κωδικό «b»', async () => {
    await labeled({ GITHUB_REPOSITORY: 'YorgosPag/pagonis-bim' });
    assert.match(minimata[0].text, /PR #7 \(pagonis-bim\)/);
    assert.equal(minimata[0].reply_markup.inline_keyboard[0][0].callback_data, koumpi('e', 7, SHA, 'b'));
  });

  test('άλλη ετικέτα → τίποτα: καμία κλήση, ούτε σφάλμα για τα Secrets', async () => {
    for (const ETIKETA of ['egkrithike', 'apo-claude', 'elegxthike-claude-2', '']) {
      assert.equal(await labeled({ ETIKETA, TELEGRAM_EGKRISI_TOKEN: '' }), 'alli-etiketa');
    }
    assert.deepEqual(kliseis, []);
  });

  test('δεύτερο labeled στην ίδια έκδοση → κανένα μήνυμα · σε νέα έκδοση → νέο μήνυμα', async () => {
    sxolia = Array.from({ length: 100 }, () => ({ user: { login: 'x' }, body: 'σχόλιο' }));   // το ίχνος πέφτει στη 2η σελίδα
    await labeled();
    assert.equal(await labeled(), 'idi');
    assert.equal(minimata.length, 1);
    pr.head.sha = SHA2;
    assert.equal(await labeled({ PR_SHA: SHA2 }), 'etoimo');
    assert.equal(minimata.length, 2);
  });

  test('σημάδι σε σχόλιο άλλου χρήστη δεν μετρά ως ίχνος', async () => {
    sxolia = [{ user: { login: 'x' }, body: simadi(SHA, true) }];
    assert.equal(await labeled(), 'etoimo');
  });

  test('κόκκινοι έλεγχοι → χωρίς κουμπί, με εξήγηση · δεύτερη φορά κανένα · όταν γίνουν πράσινοι → το «έτοιμο»', async () => {
    checkRuns = [{ name: 'dokimes', status: 'completed', conclusion: 'failure' }];
    assert.equal(await labeled(), 'oxi-etoimo');
    xorisKoumpi(/Οι έλεγχοι δεν είναι πράσινοι[\s\S]*❌ δεν πέρασαν: dokimes/);
    assert.equal(await labeled(), 'idi');
    checkRuns = PRASINOI;
    assert.equal(await labeled(), 'etoimo');
    assert.equal(minimata.length, 2);
  });

  test('έλεγχοι που τρέχουν: περιμένει να τελειώσουν · αν δεν τελειώσουν → χωρίς κουμπί', async () => {
    const trexei = [{ name: 'dokimes', status: 'in_progress', conclusion: null }];
    checkRuns = trexei;
    await labeled();
    xorisKoumpi(/⏳ τρέχουν ακόμη: dokimes/);
    minimata = [];
    stoCheckRuns = () => { checkRuns = PRASINOI; };
    assert.equal(await labeled({ ANAMONI_ELEGXON_S: '5' }), 'etoimo');
  });

  test('νέο commit όσο περίμενε τους ελέγχους → χωρίς κουμπί, «χρειάζεται νέο έλεγχο Claude»', async () => {
    stoCheckRuns = () => { pr.head.sha = SHA2; pr.labels = [{ name: ETIKETES.anamoni }]; };
    assert.equal(await labeled(), 'oxi-etoimo');
    xorisKoumpi(/νέο commit μετά τον έλεγχο \(aaaaaaa → bbbbbbb\)/);
  });

  test('ίδια έκδοση αλλά το κουμπί δεν θα έκανε merge (ετικέτα που βγήκε, απόρριψη, draft) → χωρίς κουμπί', async () => {
    for (const [o, giati] of [
      [{ labels: [] }, /elegxthike-claude αφαιρέθηκε/],
      [{ labels: [{ name: ETIKETES.elegxthike }, { name: ETIKETES.aporrifthike }] }, /ήδη την ετικέτα aporrifthike/],
      [{ draft: true }, /πρόχειρο/],
    ]) {
      minimata = []; sxolia = [];
      const prin = pr;
      pr = { ...pr, ...o };
      await labeled();
      xorisKoumpi(giati);
      pr = prin;
    }
  });

  test('PR που έκλεισε στο μεταξύ → κανένα μήνυμα', async () => {
    pr.state = 'closed';
    assert.equal(await labeled(), 'kleisto');
    assert.equal(minimata.length, 0);
  });

  test('το ίχνος δεν διαβάζεται / δεν γράφεται → το μήνυμα φεύγει έτσι κι αλλιώς, μετά από 3 προσπάθειες', async () => {
    sfalma = (m, p) => p.endsWith('/comments');
    assert.equal(await labeled(), 'etoimo');
    assert.equal(minimata.length, 1);
    assert.equal(kliseis.filter(k => k === `POST /repos/${REPO}/issues/7/comments`).length, 3);
  });

  test('το Telegram ή το GitHub δεν απαντά → ΣΦΑΛΜΑ «ΔΕΝ στάλθηκε ειδοποίηση», χωρίς ίχνος (το re-run ξαναστέλνει)', async () => {
    for (const ti of [/sendMessage$/, /pulls\/7$/]) {
      sfalma = (m, p) => ti.test(p);
      await assert.rejects(labeled(), e => /^ΔΕΝ στάλθηκε ειδοποίηση — /.test(e.message) && !/ΨΕΥΤΙΚΟ/.test(e.message));
      assert.equal(sxolia.length, 0);
    }
  });

  test('opened: το αρχικό μήνυμα μένει ίδιο, χωρίς ίχνος', async () => {
    assert.equal(await labeled({ ENERGEIA: 'opened', ETIKETA: '' }), 'stalthike');
    assert.match(minimata[0].text, /^🔔 <b>Έγκριση PR #7/);
    assert.equal(sxolia.length, 0);
  });

  test('workflow και κοινό action: γεγονός labeled, ίδια ετικέτα με τον κώδικα, γεγονός και ετικέτα περνούν μέσω env', () => {
    const diavase = f => readFileSync(new URL(`../../.github/${f}`, import.meta.url), 'utf8');
    const wf = diavase('workflows/telegram-egkrisi.yml'), action = diavase('actions/telegram-egkrisi/action.yml');
    assert.match(wf, /^ {4}types: \[opened, reopened, ready_for_review, labeled\]$/m);
    assert.ok(wf.includes(`(github.event.action != 'labeled' || github.event.label.name == '${ETIKETES.elegxthike}')`));
    assert.match(wf, /^ {6}cancel-in-progress: false$/m);
    assert.match(action, /default: \$\{\{ github\.event\.action \}\}/);
    assert.match(action, /default: \$\{\{ github\.event\.label\.name \}\}/);
    assert.match(action, /^ {8}ENERGEIA: \$\{\{ inputs\.energeia \}\}$/m);
    assert.match(action, /^ {8}ETIKETA: \$\{\{ inputs\.etiketa \}\}$/m);
    assert.match(action, /Ετικέτα «αναμονή έγκρισης»\n {6}if: inputs\.energeia != 'labeled'/);
  });
});

describe('ΤΕΣΤ-NODE-01 (#91): καμία εγγραφή στο stdout της διεργασίας του node --test', () => {
  test('το kyrio γράφει μόνο στο log που του δίνεται, ποτέ στο process.stdout', async () => {
    const grapse = process.stdout.write;
    let stoStdout = 0;
    // μόνο κείμενο: ο ίδιος ο runner γράφει δυαδικά (Buffer) στο ίδιο κανάλι
    process.stdout.write = (...a) => { if (typeof a[0] === 'string') stoStdout += 1; return grapse.apply(process.stdout, a); };
    try { assert.equal(await labeled(), 'etoimo'); } finally { process.stdout.write = grapse; }
    assert.equal(stoStdout, 0);
    assert.ok(grammes.some(g => g.startsWith('✓ PR ')), grammes.join('\n'));
  });
});
