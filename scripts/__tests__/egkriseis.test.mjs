// Δοκιμές της έγκρισης μέσω Telegram (ΡΟΗ-01), με ΨΕΥΤΙΚΟ Telegram API (τοπικός HTTP server) και ψεύτικο gh.
// Καμία κλήση στο πραγματικό Telegram ή στο GitHub.
//   node --test "scripts/__tests__/*.test.mjs"
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import { ERGASIA_TELEGRAM, diavaseKoumpi, koumpi, synopsiElegxon, telegram } from '../egkriseis_koina.mjs';
import { gyros } from '../egkriseis_telegram.mjs';
import { kyrio as minimaPR, minima, perilipsi } from '../telegram_pr_minima.mjs';

const GIORGOS = '111111';
const XENOS = '999999';
const SHA = 'a'.repeat(40);
const SHA2 = 'b'.repeat(40);
const PRASINOI = [
  { name: 'gitleaks', status: 'COMPLETED', conclusion: 'SUCCESS' },
  { name: 'dokimes', status: 'COMPLETED', conclusion: 'SUCCESS' },
  { name: ERGASIA_TELEGRAM, status: 'IN_PROGRESS', conclusion: null },
];

// ---- ψεύτικο Telegram API ----
let server, vasi, kliseis, ouraUpdates, checkRuns, palioPatima;
before(async () => {
  server = createServer((req, res) => {
    let s = '';
    req.on('data', c => { s += c; });
    req.on('end', () => {
      const url = new URL(req.url, 'http://x');
      if (url.pathname.includes('/check-runs')) {            // ψεύτικο GitHub API για το telegram_pr_minima
        res.end(JSON.stringify({ check_runs: checkRuns }));
        return;
      }
      const [, bot, methodos] = url.pathname.split('/');
      const soma = s ? JSON.parse(s) : {};
      kliseis.push({ bot, methodos, soma });
      res.setHeader('content-type', 'application/json');
      // όπως το πραγματικό Telegram: πάτημα που απαντιέται αργά (μετά από ~15'') → 400 «query is too old»
      if (methodos === 'answerCallbackQuery' && palioPatima) {
        res.end(JSON.stringify({ ok: false, description: 'Bad Request: query is too old and response timeout expired or query ID is invalid' }));
        return;
      }
      const result = methodos === 'getUpdates' ? ouraUpdates.splice(0) : true;
      res.end(JSON.stringify({ ok: true, result }));
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  vasi = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => { kliseis = []; ouraUpdates = []; checkRuns = []; palioPatima = false; });

// ---- ψεύτικο gh ----
function fakeGh(pr) {
  const g = { merges: [], sxolia: [], etiketes: [], pr: () => { kliseis.push({ methodos: 'gh:pr' }); return { ...pr, etiketes: [...pr.etiketes] }; } };
  g.merge = (n, sha) => { kliseis.push({ methodos: 'gh:merge' }); g.merges.push({ n, sha }); pr.state = 'MERGED'; };
  g.sxolio = (n, k) => { kliseis.push({ methodos: 'gh:sxolio' }); g.sxolia.push({ n, k }); };
  g.etiketa = (n, prosthese, afairese) => {
    kliseis.push({ methodos: 'gh:etiketa' });
    g.etiketes.push({ n, prosthese, afairese });
    pr.etiketes = [...pr.etiketes.filter(e => e !== afairese), prosthese];
  };
  return g;
}
const neoPR = (o = {}) => ({ state: 'OPEN', sha: SHA, titlos: 'Δοκιμή', url: 'https://github.com/x/y/pull/7', etiketes: ['anamoni-egkrisis'], elegxoi: PRASINOI, ...o });
const deps = gh => ({ chatId: GIORGOS, tg: telegram('ΨΕΥΤΙΚΟ', vasi), gh, apofasismena: new Set(), log: () => {} });
let uid = 100;
const patima = (data, apo = GIORGOS) => ({
  update_id: uid++,
  callback_query: { id: `cq${uid}`, from: { id: Number(apo) }, data, message: { message_id: 5, chat: { id: Number(apo) } } },
});
const apantiseis = () => kliseis.filter(k => k.methodos === 'answerCallbackQuery').map(k => k.soma.text);
const minimata = () => kliseis.filter(k => k.methodos === 'sendMessage').map(k => k.soma.text);
/** Το Telegram θέλει απάντηση σε ~15'': η ΠΡΩΤΗ κλήση μετά το getUpdates είναι η απάντηση, πριν από κάθε κλήση στο GitHub. */
const amesiApantisi = () => assert.equal(kliseis.filter(k => k.methodos !== 'getUpdates')[0].methodos, 'answerCallbackQuery',
  `σειρά: ${kliseis.map(k => k.methodos).join(' → ')}`);

describe('κουμπιά Telegram (egkriseis_telegram.mjs)', () => {
  test('εγκρίνω με πράσινους ελέγχους → merge της έκδοσης που είδε, σχόλιο, ετικέτα egkrithike', async () => {
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    const { offset, apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['egkrithike']);
    assert.equal(offset, uid);
    assert.deepEqual(gh.merges, [{ n: 7, sha: SHA }]);
    assert.match(gh.sxolia[0].k, /^Εγκρίθηκε από Γιώργο Παγώνη μέσω Telegram, \d/);
    assert.deepEqual(gh.etiketes, [{ n: 7, prosthese: 'egkrithike', afairese: 'anamoni-egkrisis' }]);
    assert.ok(kliseis.some(k => k.methodos === 'editMessageReplyMarkup'), 'τα κουμπιά βγαίνουν από το μήνυμα');
    amesiApantisi();
    assert.match(minimata().at(-1), /^✅ Εγκρίθηκε και συγχωνεύτηκε το PR #7/);
  });

  test('η απάντηση στο πάτημα αργεί / απορρίπτεται («query is too old») → η έγκριση ΟΛΟΚΛΗΡΩΝΕΤΑΙ: merge, ίχνος, μήνυμα', async () => {
    palioPatima = true;
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['egkrithike'], 'το «egkrithike» φέρνει και τον άμεσο συγχρονισμό του φακέλου');
    assert.deepEqual(gh.merges, [{ n: 7, sha: SHA }]);
    assert.equal(gh.sxolia.length, 1);
    assert.equal(gh.etiketes[0].prosthese, 'egkrithike');
    assert.ok(kliseis.some(k => k.methodos === 'editMessageReplyMarkup'));
    assert.match(minimata().at(-1), /^✅ Εγκρίθηκε και συγχωνεύτηκε/);
  });

  test('απορρίπτω → σχόλιο + ετικέτα aporrifthike, χωρίς merge', async () => {
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima(koumpi('a', 7, SHA)));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['aporrifthike']);
    assert.equal(gh.merges.length, 0);
    assert.match(gh.sxolia[0].k, /^Απορρίφθηκε από Γιώργο Παγώνη μέσω Telegram/);
    assert.equal(gh.etiketes[0].prosthese, 'aporrifthike');
    amesiApantisi();
  });

  test('άγνωστο chat id → «Δεν επιτρέπεται», καμία ενέργεια στο GitHub', async () => {
    const gh = fakeGh(neoPR());
    let rotithike = false;
    gh.pr = () => { rotithike = true; return neoPR(); };
    ouraUpdates.push(patima(koumpi('e', 7, SHA), XENOS));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['agnostos']);
    assert.equal(rotithike, false);
    assert.equal(gh.merges.length + gh.sxolia.length + gh.etiketes.length, 0);
    assert.deepEqual(apantiseis(), ['Δεν επιτρέπεται.']);
    assert.equal(minimata().length, 0, 'κανένα μήνυμα προς τον ξένο');
  });

  test('κόκκινοι έλεγχοι → «Οι έλεγχοι δεν πέρασαν», χωρίς merge, τα κουμπιά μένουν', async () => {
    const gh = fakeGh(neoPR({ elegxoi: [...PRASINOI, { name: 'syntaxi', status: 'COMPLETED', conclusion: 'FAILURE' }] }));
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['kokkinoi']);
    assert.equal(gh.merges.length, 0);
    amesiApantisi();
    assert.match(minimata()[0], /^⚠️ PR #7: Οι έλεγχοι δεν πέρασαν.*syntaxi/);
    assert.ok(!kliseis.some(k => k.methodos === 'editMessageReplyMarkup'));
  });

  test('διπλό πάτημα → ένα merge, το δεύτερο «έχει ήδη συγχωνευθεί»', async () => {
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima(koumpi('e', 7, SHA)), patima(koumpi('e', 7, SHA)));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['egkrithike', 'idi']);
    assert.equal(gh.merges.length, 1);
    assert.equal(gh.sxolia.length, 1);
    assert.match(minimata().at(-1), /^ℹ️ Το PR #7 έχει ήδη συγχωνευθεί/);
  });

  test('διπλό πάτημα στο «Απορρίπτω» και μετά «Εγκρίνω» → καμία δεύτερη απόφαση', async () => {
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima(koumpi('a', 7, SHA)), patima(koumpi('a', 7, SHA)), patima(koumpi('e', 7, SHA)));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['aporrifthike', 'idi', 'idi']);
    assert.equal(gh.merges.length, 0);
    assert.equal(gh.sxolia.length, 1);
  });

  test('το PR άλλαξε μετά το μήνυμα → χωρίς merge, νέο μήνυμα με κουμπιά της νέας έκδοσης', async () => {
    const gh = fakeGh(neoPR({ sha: SHA2 }));
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['nea-ekdosi']);
    assert.equal(gh.merges.length, 0);
    const neo = kliseis.find(k => k.methodos === 'sendMessage');
    assert.equal(neo.soma.reply_markup.inline_keyboard[0][0].callback_data, koumpi('e', 7, SHA2));
    assert.match(neo.soma.text, /άλλαξε μετά το μήνυμα/);
    amesiApantisi();
  });

  test('έλεγχοι που τρέχουν ακόμη → χωρίς merge', async () => {
    const gh = fakeGh(neoPR({ elegxoi: [{ name: 'dokimes', status: 'IN_PROGRESS', conclusion: null }] }));
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['xoris-elegxous']);
    assert.equal(gh.merges.length, 0);
  });

  test('πλαστό κουμπί → «Άγνωστο κουμπί»', async () => {
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima('e:7:xyz; rm -rf /'));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['akyro']);
    assert.equal(gh.merges.length, 0);
  });
});

describe('μήνυμα έγκρισης από το GitHub Actions (telegram_pr_minima.mjs)', () => {
  const ENV = {
    PR_NUMBER: '7', PR_TITLE: 'ΡΟΗ-01 <δοκιμή>', PR_URL: 'https://github.com/x/y/pull/7', PR_SHA: SHA,
    PR_BODY: 'Closes #3\n\n## Τι άλλαξε\nΝέα ροή εγκρίσεων.\n\n## Δοκιμές\nόλες',
    GITHUB_REPOSITORY: 'x/y', GITHUB_TOKEN: 't', ANAMONI_ELEGXON_S: '0', BIMA_S: '0',
  };

  test('χωρίς Secrets → παράλειψη με σημείωση, χωρίς σφάλμα και χωρίς κλήση', async () => {
    assert.equal(await minimaPR({ ...ENV }), 'paraleipsi');
    assert.equal(kliseis.length, 0);
  });

  test('με Secrets → ένα μήνυμα στο chat του Γιώργου, με περίληψη, εισιτήριο, ελέγχους και κουμπιά', async () => {
    checkRuns = [
      { name: 'gitleaks', status: 'completed', conclusion: 'success' },
      { name: ERGASIA_TELEGRAM, status: 'in_progress', conclusion: null },
    ];
    const r = await minimaPR({ ...ENV, TELEGRAM_EGKRISI_TOKEN: 'ΨΕΥΤΙΚΟ', TELEGRAM_EGKRISI_CHAT_ID: GIORGOS, TELEGRAM_API: vasi, GITHUB_API_URL: vasi });
    assert.equal(r, 'stalthike');
    assert.equal(kliseis.length, 1);
    const { soma } = kliseis[0];
    assert.equal(soma.chat_id, GIORGOS);
    assert.match(soma.text, /PR #7/);
    assert.match(soma.text, /ΡΟΗ-01 &lt;δοκιμή&gt;/);
    assert.match(soma.text, /Εισιτήριο: #3/);
    assert.match(soma.text, /Νέα ροή εγκρίσεων\./);
    assert.doesNotMatch(soma.text, /όλες/, 'μόνο η ενότητα «Τι άλλαξε»');
    assert.match(soma.text, /✅ όλοι πράσινοι \(1\)/);
    assert.deepEqual(soma.reply_markup.inline_keyboard[0].map(b => diavaseKoumpi(b.callback_data)),
      [{ praxi: 'e', n: 7, sha: SHA }, { praxi: 'a', n: 7, sha: SHA }]);
  });

  test('περίληψη χωρίς πρότυπο / πολύ μεγάλη', () => {
    assert.equal(perilipsi(''), '(χωρίς περιγραφή)');
    assert.equal(perilipsi('x'.repeat(900)).length, 498);
    assert.match(minima({ n: 1, titlos: 't', url: 'u', soma: '', elegxoi: synopsiElegxon([]) }), /δεν βρέθηκαν έλεγχοι/);
  });
});

describe('σύνοψη ελέγχων και κουμπιά (egkriseis_koina.mjs)', () => {
  test('πράσινο / κόκκινο / τρέχει / κανένας, και η εργασία του Telegram δεν μετρά', () => {
    assert.equal(synopsiElegxon(PRASINOI).katastasi, 'prasino');
    assert.equal(synopsiElegxon([{ name: 'a', status: 'completed', conclusion: 'cancelled' }]).katastasi, 'kokkino');
    assert.equal(synopsiElegxon([{ name: 'a', status: 'queued' }]).katastasi, 'trexei');
    assert.equal(synopsiElegxon([{ name: ERGASIA_TELEGRAM, status: 'completed', conclusion: 'failure' }]).katastasi, 'kanenas');
    assert.equal(synopsiElegxon([{ context: 'ci', state: 'FAILURE' }]).katastasi, 'kokkino');
    assert.equal(synopsiElegxon([{ name: 'a', status: 'COMPLETED', conclusion: 'SKIPPED' }]).katastasi, 'prasino');
  });

  test('κουμπί: χωράει στα 64 bytes του Telegram και απορρίπτει ό,τι δεν είναι ακριβώς e|a:αριθμός:sha', () => {
    assert.ok(Buffer.byteLength(koumpi('e', 9999999, SHA)) <= 64);
    assert.deepEqual(diavaseKoumpi(koumpi('a', 12, SHA)), { praxi: 'a', n: 12, sha: SHA });
    for (const kako of ['', 'x:1:' + SHA, 'e:1:' + SHA.slice(1), 'e:-1:' + SHA, `e:1:${SHA}\n`]) assert.equal(diavaseKoumpi(kako), null);
  });

  test('ασφάλεια: το workflow με το κλειδί δεν τρέχει ΠΟΤΕ κώδικα του PR', () => {
    const yml = readFileSync(new URL('../../.github/workflows/telegram-egkrisi.yml', import.meta.url), 'utf8');
    const kodikas = yml.split('\n').filter(g => !/^\s*#/.test(g)).join('\n');
    assert.match(kodikas, /^ {2}pull_request_target:$/m, 'ο ορισμός του workflow πρέπει να έρχεται από το main');
    assert.doesNotMatch(kodikas, /^ {2}pull_request:$/m);
    assert.doesNotMatch(kodikas, /^\s+ref:/m, 'κανένα checkout άλλου ref (π.χ. του head του PR)');
    for (const g of kodikas.split('\n').filter(x => /^\s+run:/.test(x))) {
      assert.doesNotMatch(g, /\$\{\{/, `δεδομένα του PR μόνο μέσω env, όχι μέσα στην εντολή: ${g.trim()}`);
    }
  });

  test('το όνομα της εργασίας Telegram στο workflow = ERGASIA_TELEGRAM', () => {
    const yml = readFileSync(new URL('../../.github/workflows/telegram-egkrisi.yml', import.meta.url), 'utf8');
    assert.match(yml, new RegExp(`^  ${ERGASIA_TELEGRAM}:\\n(?:.*\\n)*?    name: ${ERGASIA_TELEGRAM}$`, 'm'));
  });
});
