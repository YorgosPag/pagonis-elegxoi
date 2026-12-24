// Δοκιμές της έγκρισης μέσω Telegram (ΡΟΗ-01), με ΨΕΥΤΙΚΟ Telegram API (τοπικός HTTP server) και ψεύτικο gh.
// Καμία κλήση στο πραγματικό Telegram ή στο GitHub.
//   node --test "scripts/__tests__/*.test.mjs"
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  APOTHETIRIA, ERGASIA_TELEGRAM, ETIKETES, REPO, diadromesArxeion, diavaseKoumpi, koumpi, monoMitroo, pliktrologio, synopsiElegxon, telegram,
  xreiazetaiElegxoClaude,
} from '../egkriseis_koina.mjs';
import {
  ANAMONES_MS, ORIO_GH_MS, PLIROFORIA, diadromesApoGhApi, ghCli, gyros, orioGhApoRythmiseis, pelatesGh,
} from '../egkriseis_telegram.mjs';

const BIM = 'YorgosPag/pagonis-bim';
import { diadromesPR, kyrio, minima, perilipsi } from '../telegram_pr_minima.mjs';

// ΤΕΣΤ-NODE-01 (#91): τα μηνύματα προόδου σε συλλέκτη, ποτέ στο stdout (= κανάλι αναφορών του node --test)
const minimaPR = env => kyrio(env, { log: () => {} });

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
let server, vasi, kliseis, ouraUpdates, checkRuns, palioPatima, tgApotyxia, tgSfalmata, arxeiaPR, arxeiaApotyxia, arxeiaKliseis;
before(async () => {
  server = createServer((req, res) => {
    let s = '';
    req.on('data', c => { s += c; });
    req.on('end', () => {
      const url = new URL(req.url, 'http://x');
      if (/\/pulls\/\d+\/files$/.test(url.pathname)) {      // ψεύτικο REST pulls/{n}/files, με σελίδες (ΠΥΛΗ-02)
        arxeiaKliseis.push(url.pathname + url.search);
        if (arxeiaApotyxia) { res.statusCode = 500; res.end('{}'); return; }
        const selida = Number(url.searchParams.get('page') || 1), ana = Number(url.searchParams.get('per_page') || 30);
        res.end(JSON.stringify(arxeiaPR.slice((selida - 1) * ana, selida * ana)));
        return;
      }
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
      if (methodos === 'sendMessage' && tgApotyxia) {          // π.χ. λάθος chat id: το Telegram απαντά ok:false
        res.end(JSON.stringify({ ok: false, description: 'Bad Request: chat not found' }));
        return;
      }
      if (tgSfalmata[methodos]?.length) {                      // ΠΥΛΗ-03: αποτυχίες με τη σειρά, μετά κανονικά
        res.end(JSON.stringify({ ok: false, description: tgSfalmata[methodos].shift() }));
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
beforeEach(() => {
  kliseis = []; ouraUpdates = []; checkRuns = []; palioPatima = false; tgApotyxia = false; tgSfalmata = {};
  arxeiaPR = []; arxeiaApotyxia = false; arxeiaKliseis = [];
});

// ---- ψεύτικο gh ----
function fakeGh(pr) {
  const g = { repos: [], merges: [], sxolia: [], etiketes: [], pr: () => { kliseis.push({ methodos: 'gh:pr' }); return { ...pr, etiketes: [...pr.etiketes] }; } };
  g.merge = (n, sha) => { kliseis.push({ methodos: 'gh:merge' }); g.merges.push({ n, sha }); pr.state = 'MERGED'; };
  g.sxolio = (n, k) => { kliseis.push({ methodos: 'gh:sxolio' }); g.sxolia.push({ n, k }); };
  g.etiketa = (n, prosthese, afairese) => {
    kliseis.push({ methodos: 'gh:etiketa' });
    g.etiketes.push({ n, prosthese, afairese });
    pr.etiketes = [...pr.etiketes.filter(e => e !== afairese), prosthese];
  };
  return g;
}
// προεπιλογή: PR που ο Claude έχει ήδη ελέγξει (ΠΥΛΗ-01)· τα τεστ της πύλης αλλάζουν κλάδο / ετικέτες ρητά
const ELEGXTHIKE = 'elegxthike-claude';
const neoPR = (o = {}) => ({
  state: 'OPEN', sha: SHA, klados: 'ergasia-01', titlos: 'Δοκιμή', url: 'https://github.com/x/y/pull/7',
  etiketes: ['anamoni-egkrisis', ELEGXTHIKE], elegxoi: PRASINOI, ...o,
});
const deps = gh => ({
  chatId: GIORGOS, tg: telegram('ΨΕΥΤΙΚΟ', vasi), gh: repo => { gh.repos.push(repo); return gh; }, apofasismena: new Set(), log: () => {},
});
let uid = 100;
const patima = (data, apo = GIORGOS) => ({
  update_id: uid++,
  callback_query: { id: `cq${uid}`, from: { id: Number(apo) }, data, message: { message_id: 5, chat: { id: Number(apo) } } },
});
const apantiseis = () => kliseis.filter(k => k.methodos === 'answerCallbackQuery').map(k => k.soma.text);
const minimata = () => kliseis.filter(k => k.methodos === 'sendMessage').map(k => k.soma.text);
/** Κάθε αλλαγή των κουμπιών του μηνύματος, με τη σειρά· και πόσα κουμπιά ΑΠΟΦΑΣΗΣ έχει μία (όχι τα κουμπιά-ενδείξεις). */
const allagesKoumpion = () => kliseis.filter(k => k.methodos === 'editMessageReplyMarkup').map(k => k.soma.reply_markup);
const apofaseis = m => m.inline_keyboard.flat().filter(b => diavaseKoumpi(b.callback_data)).length;
const endeixeis = m => m.inline_keyboard.flat().filter(b => b.callback_data === 'pliroforia').map(b => b.text);
/** Τα κουμπιά απόφασης έφυγαν: η τελευταία αλλαγή δεν έχει κανένα. */
const koumpiaEfygan = () => allagesKoumpion().length > 0 && apofaseis(allagesKoumpion().at(-1)) === 0;
/** Τα κουμπιά απόφασης είναι στη θέση τους: καμία αλλαγή, ή η τελευταία τα ξαναβάζει (και τα δύο). */
const koumpiaMenoun = () => allagesKoumpion().length === 0 || apofaseis(allagesKoumpion().at(-1)) === 2;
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

  test('ΜΗΤΡ-ΕΡΓ-02 (#700): η απόρριψη ξαναγράφει αμέσως το μητρώο· σφάλμα του δεν αλλάζει την απόρριψη', async () => {
    for (const apotixia of [false, true]) {
      const gh = fakeGh(neoPR());
      let kliseisMitroou = 0;
      ouraUpdates.push(patima(koumpi('a', 7, SHA)));
      const d = { ...deps(gh), mitrooErgasion: async () => { kliseisMitroou += 1; if (apotixia) throw new Error('δίκτυο'); } };
      assert.deepEqual((await gyros(d, 0, 0)).apotelesmata, ['aporrifthike']);
      assert.equal(kliseisMitroou, 1);
      assert.equal(gh.etiketes[0].prosthese, 'aporrifthike');
    }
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
    assert.ok(koumpiaMenoun(), 'τα κουμπιά ξαναμπαίνουν μετά το «⏳ σε εξέλιξη»');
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

  test('κουμπί του pagonis-bim → merge ΣΤΟ pagonis-bim, μήνυμα με το όνομά του', async () => {
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima(koumpi('e', 7, SHA, 'b')));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['egkrithike']);
    assert.deepEqual([...new Set(gh.repos)], [BIM]);
    assert.deepEqual(gh.merges, [{ n: 7, sha: SHA }]);
    amesiApantisi();
    assert.match(minimata().at(-1), /^✅ Εγκρίθηκε και συγχωνεύτηκε το PR #7 \(pagonis-bim\)/);
  });

  test('ίδιος αριθμός PR σε δύο repositories = δύο χωριστές αποφάσεις', async () => {
    const gh = fakeGh(neoPR());
    const d = deps(gh);
    ouraUpdates.push(patima(koumpi('a', 7, SHA)));
    await gyros(d, 0, 0);
    gh.pr = () => ({ ...neoPR(), etiketes: ['anamoni-egkrisis', ELEGXTHIKE] });
    ouraUpdates.push(patima(koumpi('e', 7, SHA, 'b')));
    const { apotelesmata } = await gyros(d, 0, 0);
    assert.deepEqual(apotelesmata, ['egkrithike'], 'η απόρριψη του #7 του pagonis-elegxoi δεν «κλειδώνει» το #7 του pagonis-bim');
    assert.deepEqual(gh.repos, [REPO, BIM]);
  });

  test('το PR του pagonis-bim άλλαξε → τα νέα κουμπιά κρατούν τον κωδικό του repository', async () => {
    const gh = fakeGh(neoPR({ sha: SHA2 }));
    ouraUpdates.push(patima(koumpi('e', 7, SHA, 'b')));
    assert.deepEqual((await gyros(deps(gh), 0, 0)).apotelesmata, ['nea-ekdosi']);
    const neo = kliseis.find(k => k.methodos === 'sendMessage');
    assert.equal(neo.soma.reply_markup.inline_keyboard[0][0].callback_data, koumpi('e', 7, SHA2, 'b'));
  });

  test('κουμπί με άγνωστο κωδικό repository → «Άγνωστο κουμπί», καμία κλήση στο GitHub', async () => {
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima(`e:z:7:${SHA}`));
    const { apotelesmata } = await gyros(deps(gh), 0, 0);
    assert.deepEqual(apotelesmata, ['akyro']);
    assert.deepEqual(gh.repos, []);
  });

  test('πελάτες gh: ένας ανά repository, μόνο για τα γνωστά', () => {
    const ftiaxtikan = [];
    const gh = pelatesGh(repo => { ftiaxtikan.push(repo); return { repo }; });
    assert.equal(gh(BIM), gh(BIM));
    assert.equal(gh(REPO).repo, REPO);
    assert.deepEqual(ftiaxtikan, [BIM, REPO]);
    assert.throws(() => gh('kapoios/allos'), /άγνωστο repository/);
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
    GITHUB_REPOSITORY: REPO, GITHUB_TOKEN: 't', ANAMONI_ELEGXON_S: '0', BIMA_S: '0',
  };

  test('χωρίς Secrets → ΣΦΑΛΜΑ «ΔΕΝ στάλθηκε ειδοποίηση — λείπει …», χωρίς καμία κλήση (ΠΥΛΗ-01 σημ. 8)', async () => {
    await assert.rejects(minimaPR({ ...ENV }),
      /^Error: ΔΕΝ στάλθηκε ειδοποίηση — λείπει το Secret TELEGRAM_EGKRISI_TOKEN \/ TELEGRAM_EGKRISI_CHAT_ID του YorgosPag\/pagonis-elegxoi/);
    await assert.rejects(minimaPR({ ...ENV, TELEGRAM_EGKRISI_TOKEN: 'ΨΕΥΤΙΚΟ' }), /λείπει το Secret TELEGRAM_EGKRISI_CHAT_ID του/);
    await assert.rejects(minimaPR({ ...ENV, TELEGRAM_EGKRISI_CHAT_ID: GIORGOS }), /λείπει το Secret TELEGRAM_EGKRISI_TOKEN του/);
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
      [{ praxi: 'e', n: 7, sha: SHA, kod: '', repo: REPO }, { praxi: 'a', n: 7, sha: SHA, kod: '', repo: REPO }]);
  });

  test('PR του pagonis-bim → κουμπιά με κωδικό «b» και το όνομα του repository στον τίτλο', async () => {
    const r = await minimaPR({ ...ENV, GITHUB_REPOSITORY: BIM, TELEGRAM_EGKRISI_TOKEN: 'ΨΕΥΤΙΚΟ', TELEGRAM_EGKRISI_CHAT_ID: GIORGOS, TELEGRAM_API: vasi, GITHUB_API_URL: vasi });
    assert.equal(r, 'stalthike');
    const { soma } = kliseis.at(-1);
    assert.match(soma.text, /Έγκριση PR #7 \(pagonis-bim\)/);
    assert.equal(soma.reply_markup.inline_keyboard[0][0].callback_data, koumpi('e', 7, SHA, 'b'));
    assert.equal(diavaseKoumpi(soma.reply_markup.inline_keyboard[0][1].callback_data).repo, BIM);
  });

  test('άγνωστο repository → σφάλμα ΠΡΙΝ από κάθε κλήση (ποτέ κουμπί που δεν θα αναγνωριστεί)', async () => {
    await assert.rejects(
      minimaPR({ ...ENV, GITHUB_REPOSITORY: 'x/y', TELEGRAM_EGKRISI_TOKEN: 'ΨΕΥΤΙΚΟ', TELEGRAM_EGKRISI_CHAT_ID: GIORGOS, TELEGRAM_API: vasi, GITHUB_API_URL: vasi }),
      /άγνωστο repository/);
    assert.equal(kliseis.length, 0);
  });

  test('περίληψη χωρίς πρότυπο / πολύ μεγάλη', () => {
    assert.equal(perilipsi(''), '(χωρίς περιγραφή)');
    assert.equal(perilipsi('x'.repeat(900)).length, 498);
    assert.match(minima({ n: 1, titlos: 't', url: 'u', soma: '', elegxoi: synopsiElegxon([]) }), /δεν βρέθηκαν έλεγχοι/);
  });
});

describe('σύνοψη ελέγχων και κουμπιά (egkriseis_koina.mjs)', () => {
  test('ΥΠΟΔ-02: ίδιο όνομα δύο φορές στο ίδιο SHA ⇒ μετρά μόνο το νεότερο (ακυρωμένο παλιό + νέο)', () => {
    const akyro = { id: 1, name: 'paragogo', status: 'completed', conclusion: 'cancelled', started_at: '2026-12-20T18:25:00Z' };
    const neo = { id: 2, name: 'paragogo', status: 'completed', conclusion: 'success', started_at: '2026-12-20T18:30:00Z' };
    assert.equal(synopsiElegxon([akyro, neo]).katastasi, 'prasino');
    assert.equal(synopsiElegxon([neo, akyro]).katastasi, 'prasino', 'η σειρά δεν μετρά');
    assert.equal(synopsiElegxon([akyro, { ...neo, status: 'queued', conclusion: null }]).katastasi, 'trexei');
    assert.equal(synopsiElegxon([{ ...akyro, conclusion: 'success' }, { ...neo, conclusion: 'failure' }]).katastasi, 'kokkino', 'νεότερο κόκκινο μένει κόκκινο');
    assert.equal(synopsiElegxon([{ ...akyro, started_at: undefined, startedAt: '2026-12-20T18:25:00Z' },
      { ...neo, started_at: undefined, startedAt: '2026-12-20T18:30:00Z' }]).katastasi, 'prasino', 'και με το statusCheckRollup του gh');
    assert.equal(synopsiElegxon([{ name: 'paragogo', status: 'COMPLETED', conclusion: 'FAILURE', startedAt: '2026-12-20T18:25:00Z', workflowName: 'A' },
      { name: 'paragogo', status: 'COMPLETED', conclusion: 'SUCCESS', startedAt: '2026-12-20T18:30:00Z', workflowName: 'B' }]).katastasi, 'kokkino', 'άλλο workflow ⇒ δεν σβήνει το κόκκινο');
    assert.equal(synopsiElegxon([akyro, { ...neo, status: 'queued', conclusion: null, started_at: '0001-01-01T00:00:00Z' }]).katastasi, 'trexei', 'νέο χωρίς ώρα μετρά ως νεότερο');
  });

  test('πράσινο / κόκκινο / τρέχει / κανένας, και η εργασία του Telegram δεν μετρά', () => {
    assert.equal(synopsiElegxon(PRASINOI).katastasi, 'prasino');
    assert.equal(synopsiElegxon([{ name: 'a', status: 'completed', conclusion: 'cancelled' }]).katastasi, 'kokkino');
    assert.equal(synopsiElegxon([{ name: 'a', status: 'queued' }]).katastasi, 'trexei');
    assert.equal(synopsiElegxon([{ name: ERGASIA_TELEGRAM, status: 'completed', conclusion: 'failure' }]).katastasi, 'kanenas');
    assert.equal(synopsiElegxon([{ context: 'ci', state: 'FAILURE' }]).katastasi, 'kokkino');
    assert.equal(synopsiElegxon([{ name: 'a', status: 'COMPLETED', conclusion: 'SKIPPED' }]).katastasi, 'prasino');
  });

  test('κουμπί: χωράει στα 64 bytes του Telegram και απορρίπτει ό,τι δεν είναι ακριβώς e|a:αριθμός:sha', () => {
    for (const kod of Object.keys(APOTHETIRIA)) assert.ok(Buffer.byteLength(koumpi('e', 9999999, SHA, kod)) <= 64);
    assert.deepEqual(diavaseKoumpi(koumpi('a', 12, SHA)), { praxi: 'a', n: 12, sha: SHA, kod: '', repo: REPO });
    assert.deepEqual(diavaseKoumpi(koumpi('e', 12, SHA, 'b')), { praxi: 'e', n: 12, sha: SHA, kod: 'b', repo: BIM });
    for (const kako of [`e:z:1:${SHA}`, `e:B:1:${SHA}`, `e:bb:1:${SHA}`, `e::1:${SHA}`]) assert.equal(diavaseKoumpi(kako), null);
    for (const kako of ['', 'x:1:' + SHA, 'e:1:' + SHA.slice(1), 'e:-1:' + SHA, `e:1:${SHA}\n`]) assert.equal(diavaseKoumpi(kako), null);
  });

  test('ΠΥΛΗ-Γ (#436): κανένα workflow pull_request_target — ειδοποίηση και αφαίρεση ετικέτας τις κάνει το bot (pyli_g.mjs)', () => {
    const fakelos = new URL('../../.github/workflows/', import.meta.url);
    const arxeia = readdirSync(fakelos).filter(f => /\.ya?ml$/.test(f));
    assert.ok(arxeia.includes('elegxoi-pr.yml'));
    for (const f of ['telegram-egkrisi.yml', 'akyrosi-elegxou.yml']) assert.ok(!arxeia.includes(f), `${f} πρέπει να έχει φύγει`);
    for (const f of arxeia) {
      const kodikas = readFileSync(new URL(f, fakelos), 'utf8').split('\n').filter(g => !/^\s*#/.test(g)).join('\n');
      assert.doesNotMatch(kodikas, /pull_request_target/, f);
    }
  });

  test('ασφάλεια: το κοινό action (BLD-07) — δεδομένα μόνο μέσω env, κανένα checkout, μόνο scripts αυτού του repository', () => {
    const yml = readFileSync(new URL('../../.github/actions/telegram-egkrisi/action.yml', import.meta.url), 'utf8');
    const kodikas = yml.split('\n').filter(g => !/^\s*#/.test(g)).join('\n');
    assert.match(kodikas, /^ {2}using: composite$/m);
    assert.doesNotMatch(kodikas, /actions\/checkout/, 'κανένα checkout μέσα στο action');
    for (const g of kodikas.split('\n').filter(x => /^\s+run:/.test(x))) {
      assert.doesNotMatch(g, /\$\{\{/, `δεδομένα μόνο μέσω env, όχι μέσα στην εντολή: ${g.trim()}`);
    }
    assert.match(kodikas, /run: node "\$GITHUB_ACTION_PATH\/\.\.\/\.\.\/\.\.\/scripts\/telegram_pr_minima\.mjs"$/m);
  });

  test('κάθε εξωτερικό action καρφωμένο σε SHA 40 ψηφίων, με σχόλιο έκδοσης (BLD-07)', () => {
    const arxeia = ['../../.github/workflows/elegxoi-pr.yml', '../../.github/actions/telegram-egkrisi/action.yml'];
    let plithos = 0;
    for (const a of arxeia) {
      const yml = readFileSync(new URL(a, import.meta.url), 'utf8');
      for (const g of yml.split('\n').filter(x => /^\s+(- )?uses: /.test(x))) {
        if (/uses: \.\//.test(g)) continue;  // τοπικό action: έρχεται από το ίδιο checkout του main
        plithos++;
        assert.match(g, /uses: [\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+\s*$/, `${a}: ${g.trim()}`);
      }
    }
    assert.ok(plithos >= 8, `βρέθηκαν μόνο ${plithos} εξωτερικά actions`);
  });
});

describe('ΠΥΛΗ-01: κανένα merge πριν από τον έλεγχο του Claude · η ειδοποίηση δεν περνά ποτέ σιωπηλά', () => {
  const XORIS = ['anamoni-egkrisis'];   // χωρίς την ετικέτα elegxthike-claude

  test('ο κανόνας: ετικέτα ή κλάδος kanonas/ (μόνο mitroo/) · άγνωστα = χρειάζεται έλεγχο (ασφαλές από προεπιλογή)', () => {
    assert.equal(ETIKETES.elegxthike, 'elegxthike-claude');
    assert.equal(xreiazetaiElegxoClaude({ klados: 'ergasia', etiketes: XORIS }), true);
    assert.equal(xreiazetaiElegxoClaude({ klados: 'ergasia', etiketes: [...XORIS, ELEGXTHIKE] }), false);
    assert.equal(xreiazetaiElegxoClaude({ klados: 'kanonas/k-050', etiketes: [], diadromes: ['mitroo/K-050.md'] }), false);
    assert.equal(xreiazetaiElegxoClaude({}), true);
    for (const klados of ['kanonas', 'k-kanonas/x', 'Kanonas/x', 'x/kanonas/y']) {
      assert.equal(xreiazetaiElegxoClaude({ klados, etiketes: [], diadromes: ['mitroo/K-050.md'] }), true, klados);
    }
  });

  test('χωρίς ετικέτα → κανένα merge, «⏳ … περιμένει τον έλεγχο του Claude», τα κουμπιά μένουν, ίχνος στο log (ΠΥΛΗ-04: η έγκριση καταγράφεται)', async () => {
    const gh = fakeGh(neoPR({ etiketes: XORIS }));
    const log = [];
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    const { apotelesmata } = await gyros({ ...deps(gh), log: m => log.push(m) }, 0, 0);
    assert.deepEqual(apotelesmata, ['anamoni-claude']);
    assert.equal(gh.merges.length, 0);
    assert.deepEqual(gh.etiketes, [], 'καμία αλλαγή ετικετών');
    assert.ok(!gh.sxolia.some(x => /^Εγκρίθηκε/.test(x.k)), 'κανένα σχόλιο «Εγκρίθηκε»');
    assert.match(gh.sxolia[0].k, /^Έγκριση σε αναμονή από Γιώργο Παγώνη/, 'ΠΥΛΗ-04: ίχνος της έγκρισης σε αναμονή');
    amesiApantisi();
    assert.match(minimata().at(-1), /^⏳ PR #7: περιμένει τον έλεγχο του Claude\. Δεν έγινε merge\./);
    assert.ok(koumpiaMenoun(), 'τα κουμπιά μένουν για το νέο πάτημα');
    assert.match(log.join('\n'), /\[PR #7\] έγκριση χωρίς merge: λείπει η ετικέτα elegxthike-claude/);
  });

  test('ετικέτα + ίδιο sha → νέο πάτημα κάνει merge της ίδιας έκδοσης', async () => {
    const pr = neoPR({ etiketes: XORIS });
    const gh = fakeGh(pr);
    const d = deps(gh);
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    assert.deepEqual((await gyros(d, 0, 0)).apotelesmata, ['anamoni-claude']);
    pr.etiketes = [...XORIS, ELEGXTHIKE];               // ο Claude έβαλε την ετικέτα
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    assert.deepEqual((await gyros(d, 0, 0)).apotelesmata, ['egkrithike']);
    assert.deepEqual(gh.merges, [{ n: 7, sha: SHA }]);
  });

  test('κλάδος kanonas/… (PR κανόνα του Claude) → merge χωρίς την ετικέτα', async () => {
    const gh = fakeGh(neoPR({ klados: 'kanonas/k-050-mia-pigi-oria', etiketes: XORIS, diadromes: ['mitroo/K-050.md'] }));
    ouraUpdates.push(patima(koumpi('e', 7, SHA, 'b')));
    assert.deepEqual((await gyros(deps(gh), 0, 0)).apotelesmata, ['egkrithike']);
    assert.deepEqual(gh.merges, [{ n: 7, sha: SHA }]);
  });

  test('ετικέτα + νέο commit → το παλιό κουμπί δεν εγκρίνει τη νέα έκδοση (νέο μήνυμα, χωρίς merge)', async () => {
    const gh = fakeGh(neoPR({ sha: SHA2 }));            // η ετικέτα έμεινε, αλλά το PR έχει πια άλλη έκδοση
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    assert.deepEqual((await gyros(deps(gh), 0, 0)).apotelesmata, ['nea-ekdosi']);
    assert.equal(gh.merges.length, 0);
  });

  test('κόκκινοι έλεγχοι ΚΑΙ χωρίς ετικέτα → πρώτα οι έλεγχοι (η πύλη έρχεται μετά τους πράσινους)', async () => {
    const gh = fakeGh(neoPR({ etiketes: XORIS, elegxoi: [...PRASINOI, { name: 'x', status: 'COMPLETED', conclusion: 'FAILURE' }] }));
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    assert.deepEqual((await gyros(deps(gh), 0, 0)).apotelesmata, ['kokkinoi']);
  });


  test('ειδοποίηση: «🔎 Χρειάζεται έλεγχο Claude» όταν λείπει η ετικέτα — όχι με την ετικέτα, όχι σε kanonas/', async () => {
    const env = {
      PR_NUMBER: '7', PR_TITLE: 'Τ', PR_URL: 'https://github.com/x/y/pull/7', PR_SHA: SHA, PR_BODY: '', GITHUB_REPOSITORY: REPO,
      GITHUB_TOKEN: 't', ANAMONI_ELEGXON_S: '0', BIMA_S: '0', TELEGRAM_EGKRISI_TOKEN: 'ΨΕΥΤΙΚΟ', TELEGRAM_EGKRISI_CHAT_ID: GIORGOS,
      TELEGRAM_API: vasi, GITHUB_API_URL: vasi,
    };
    const keimeno = async o => { kliseis = []; await minimaPR({ ...env, ...o }); return kliseis.at(-1).soma.text; };
    assert.match(await keimeno({ PR_KLADOS: 'ergasia', PR_ETIKETES: '' }),
      /\n🔎 Χρειάζεται έλεγχο Claude \(ετικέτα elegxthike-claude\) πριν από το merge\.\n/);
    assert.doesNotMatch(await keimeno({ PR_KLADOS: 'ergasia', PR_ETIKETES: 'anamoni-egkrisis, elegxthike-claude' }), /🔎/);
    arxeiaPR = [{ filename: 'mitroo/K-050.md', previous_filename: null }];
    assert.doesNotMatch(await keimeno({ PR_KLADOS: 'kanonas/k-050', PR_ETIKETES: '', PR_ARXEIA_PLITHOS: '1' }), /🔎/);
    assert.match(await keimeno({}), /🔎/, 'χωρίς πληροφορία κλάδου / ετικετών = χρειάζεται έλεγχο');
  });

  test('το Telegram απαντά ok:false → ΣΦΑΛΜΑ «ΔΕΝ στάλθηκε ειδοποίηση — …» (όχι πράσινο), χωρίς το κλειδί στο μήνυμα', async () => {
    tgApotyxia = true;
    await assert.rejects(
      minimaPR({
        PR_NUMBER: '7', PR_TITLE: 'Τ', PR_URL: 'u', PR_SHA: SHA, GITHUB_REPOSITORY: REPO, GITHUB_TOKEN: 't', ANAMONI_ELEGXON_S: '0',
        BIMA_S: '0', TELEGRAM_EGKRISI_TOKEN: 'ΨΕΥΤΙΚΟ', TELEGRAM_EGKRISI_CHAT_ID: GIORGOS, TELEGRAM_API: vasi, GITHUB_API_URL: vasi,
      }),
      e => /^ΔΕΝ στάλθηκε ειδοποίηση — Telegram sendMessage: Bad Request: chat not found$/.test(e.message)
        && !e.message.includes('ΨΕΥΤΙΚΟ'));
  });

  test('ως εντολή (όπως στο GitHub Actions): χωρίς Secrets → έξοδος 1 (κόκκινη εργασία) με ::error', () => {
    const env = { ...process.env, GITHUB_REPOSITORY: BIM, PR_NUMBER: '7', PR_SHA: SHA };
    delete env.TELEGRAM_EGKRISI_TOKEN;
    delete env.TELEGRAM_EGKRISI_CHAT_ID;
    const r = spawnSync(process.execPath, [fileURLToPath(new URL('../telegram_pr_minima.mjs', import.meta.url))],
      { env, encoding: 'utf8' });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr,
      /^::error title=Telegram::✗ ΔΕΝ στάλθηκε ειδοποίηση — λείπει το Secret TELEGRAM_EGKRISI_TOKEN \/ TELEGRAM_EGKRISI_CHAT_ID του YorgosPag\/pagonis-bim/m);
  });
});

describe('ΠΥΛΗ-02: εξαίρεση κατά διαδρομή (μόνο mitroo/), όχι κατά όνομα κλάδου', () => {
  const XORIS = ['anamoni-egkrisis'];
  const KANONAS = 'kanonas/k-050';
  const xreiazetai = diadromes => xreiazetaiElegxoClaude({ klados: KANONAS, etiketes: XORIS, diadromes });

  test('kanonas/ + μόνο mitroo/ → χωρίς έλεγχο · kanonas/ + άλλο αρχείο → έλεγχος · άλλος κλάδος → έλεγχος', () => {
    assert.equal(xreiazetai(['mitroo/K-050.md', 'mitroo/K-085.md']), false);
    assert.equal(xreiazetai(['mitroo/K-050.md', 'scripts/egkriseis_koina.mjs']), true);
    assert.equal(xreiazetaiElegxoClaude({ klados: 'ergasia', etiketes: XORIS, diadromes: ['mitroo/K-050.md'] }), true);
    assert.equal(xreiazetaiElegxoClaude({ klados: 'ergasia', etiketes: [ELEGXTHIKE], diadromes: ['src/x.py'] }), false, 'η ετικέτα ισχύει πάντα');
    assert.equal(xreiazetaiElegxoClaude({ klados: KANONAS, etiketes: [ELEGXTHIKE], diadromes: ['src/x.py'] }), false);
  });

  test('ασφαλές από προεπιλογή: άγνωστη / κενή λίστα, όμοια ονόματα, κεφαλαία → έλεγχος', () => {
    for (const d of [null, undefined, [], [''], ['mitroo'], ['Mitroo/K-050.md'], ['mitroo2/x.md'], ['x/mitroo/K-050.md'], [7]]) {
      assert.equal(xreiazetai(d), true, JSON.stringify(d));
    }
    assert.equal(monoMitroo(['mitroo/a/b.md']), true);
  });

  test('μετονομασία προς mitroo/ μετρά ΚΑΙ το παλιό όνομα (μετακίνηση src/x → mitroo/x = έλεγχος)', () => {
    const d = diadromesArxeion([{ filename: 'mitroo/x.py', previous_filename: 'src/x.py' }], 1);
    assert.deepEqual(d, ['mitroo/x.py', 'src/x.py']);
    assert.equal(xreiazetai(d), true);
    assert.deepEqual(diadromesArxeion([{ filename: 'mitroo/b.md', previous_filename: 'mitroo/a.md' }], 1), ['mitroo/b.md', 'mitroo/a.md']);
  });

  test('η λίστα πρέπει να καλύπτει το πλήθος του PR (ελλιπής σελιδοποίηση = άγνωστη = έλεγχος)', () => {
    const ena = [{ filename: 'mitroo/a.md' }];
    assert.deepEqual(diadromesArxeion(ena, 1), ['mitroo/a.md']);
    assert.equal(diadromesArxeion(ena, 2), null);
    assert.equal(diadromesArxeion(null, 1), null);
    assert.deepEqual(diadromesArxeion(ena, null), ['mitroo/a.md'], 'χωρίς πλήθος: ό,τι δόθηκε');
  });

  test('bot: έξοδος του gh api --paginate --jq (γραμμές JSON) → διαδρομές· χαλασμένη / ελλιπής → null', () => {
    const exodos = '{"filename":"mitroo/K-050.md","previous_filename":null}\n{"filename":"mitroo/K-085.md","previous_filename":null}\n';
    assert.deepEqual(diadromesApoGhApi(exodos, 2), ['mitroo/K-050.md', 'mitroo/K-085.md']);
    assert.equal(diadromesApoGhApi(exodos, 3), null);
    assert.equal(diadromesApoGhApi('όχι json', 1), null);
    assert.equal(xreiazetai(diadromesApoGhApi('', 0)), true, 'κενό PR: καμία εξαίρεση');
  });

  test('bot: kanonas/ + μόνο mitroo/ → merge χωρίς ετικέτα · kanonas/ + άλλο αρχείο → ⏳ χωρίς merge · άγνωστα αρχεία → ⏳', async () => {
    for (const [diadromes, anamenetai] of [
      [['mitroo/K-050.md'], 'egkrithike'],
      [['mitroo/K-050.md', 'scripts/egkriseis_koina.mjs'], 'anamoni-claude'],
      [null, 'anamoni-claude'],
    ]) {
      const gh = fakeGh(neoPR({ klados: KANONAS, etiketes: XORIS, diadromes }));
      ouraUpdates.push(patima(koumpi('e', 7, SHA, 'b')));
      assert.deepEqual((await gyros(deps(gh), 0, 0)).apotelesmata, [anamenetai], JSON.stringify(diadromes));
      assert.equal(gh.merges.length, anamenetai === 'egkrithike' ? 1 : 0);
    }
  });

  test('ειδοποίηση: αρχεία από το REST pulls/{n}/files, με σελίδες· άλλο αρχείο στη 2η σελίδα → «🔎»', async () => {
    const env = {
      PR_NUMBER: '7', PR_TITLE: 'Τ', PR_URL: 'https://github.com/x/y/pull/7', PR_SHA: SHA, PR_BODY: '', GITHUB_REPOSITORY: BIM,
      GITHUB_TOKEN: 't', ANAMONI_ELEGXON_S: '0', BIMA_S: '0', TELEGRAM_EGKRISI_TOKEN: 'ΨΕΥΤΙΚΟ', TELEGRAM_EGKRISI_CHAT_ID: GIORGOS,
      TELEGRAM_API: vasi, GITHUB_API_URL: vasi, PR_KLADOS: KANONAS, PR_ETIKETES: '',
    };
    const keimeno = async o => { kliseis = []; await minimaPR({ ...env, ...o }); return kliseis.at(-1).soma.text; };
    const ekato = Array.from({ length: 100 }, (_, i) => ({ filename: `mitroo/K-${i}.md`, previous_filename: null }));

    arxeiaPR = ekato;
    assert.doesNotMatch(await keimeno({ PR_ARXEIA_PLITHOS: '100' }), /🔎/);
    assert.ok(arxeiaKliseis.every(k => k.startsWith('/repos/YorgosPag/pagonis-bim/pulls/7/files?per_page=100&page=')), arxeiaKliseis.join());

    arxeiaPR = [...ekato, { filename: 'src/pagonis_bim/x.py', previous_filename: null }];
    arxeiaKliseis = [];
    assert.match(await keimeno({ PR_ARXEIA_PLITHOS: '101' }), /🔎/);
    assert.equal(arxeiaKliseis.length, 2, 'διαβάστηκε και η 2η σελίδα');

    arxeiaPR = ekato;
    assert.match(await keimeno({ PR_ARXEIA_PLITHOS: '150' }), /🔎/, 'λίστα που δεν καλύπτει το πλήθος');
    arxeiaPR = [{ filename: 'mitroo/x.py', previous_filename: 'src/x.py' }];
    assert.match(await keimeno({ PR_ARXEIA_PLITHOS: '1' }), /🔎/, 'μετονομασία από έξω');
    arxeiaApotyxia = true;
    assert.match(await keimeno({ PR_ARXEIA_PLITHOS: '1' }), /🔎/, 'σφάλμα REST = έλεγχος, όχι εξαίρεση');
  });

  test('ειδοποίηση: άλλος κλάδος → κανένα αίτημα αρχείων (η πύλη δεν τα χρειάζεται)', async () => {
    arxeiaPR = [{ filename: 'mitroo/K-050.md' }];
    assert.deepEqual(await diadromesPR({ api: vasi, repo: BIM, n: 7, token: 't', plithos: '1' }), ['mitroo/K-050.md']);
    arxeiaKliseis = [];
    await minimaPR({
      PR_NUMBER: '7', PR_TITLE: 'Τ', PR_URL: 'u', PR_SHA: SHA, GITHUB_REPOSITORY: REPO, GITHUB_TOKEN: 't', ANAMONI_ELEGXON_S: '0',
      BIMA_S: '0', TELEGRAM_EGKRISI_TOKEN: 'ΨΕΥΤΙΚΟ', TELEGRAM_EGKRISI_CHAT_ID: GIORGOS, TELEGRAM_API: vasi, GITHUB_API_URL: vasi,
      PR_KLADOS: 'ergasia', PR_ETIKETES: '',
    });
    assert.deepEqual(arxeiaKliseis, []);
  });
});

describe('ΠΥΛΗ-03: μετά το merge κανένα βήμα δεν σταματά τα επόμενα · κάθε πάτημα αφήνει γραμμή στο log', () => {
  const TLS = 'gh pr comment: Post "https://api.github.com/graphql": net/http: TLS handshake timeout';
  const OLES = ANAMONES_MS.length + 1;   // 1 προσπάθεια + 3 επαναλήψεις
  /** Η μέθοδος του ψεύτικου gh αποτυγχάνει τις πρώτες `fores` φορές. eftase: η κλήση ΕΦΤΑΣΕ στο GitHub, χάθηκε η απάντηση. */
  const xalase = (gh, methodos, fores, { eftase = false, minyma = TLS } = {}) => {
    const kanoniki = gh[methodos];
    let n = 0;
    gh[methodos] = (...a) => {
      if (n++ >= fores) return kanoniki(...a);
      if (eftase) kanoniki(...a);
      throw new Error(minyma);
    };
    return () => n;
  };
  const stisimo = (o = {}) => {
    const gh = fakeGh(neoPR(o));
    gh.exeiSxolio = (n, k) => gh.sxolia.some(x => x.n === n && x.k === k);
    const log = [], anamones = [];
    const d = { ...deps(gh), log: m => log.push(m), perimene: async ms => { anamones.push(ms); } };
    return { gh, d, log, anamones };
  };
  const pataei = async (d, ...koumpia) => {
    ouraUpdates.push(...koumpia.map(k => patima(k)));
    return (await gyros(d, 0, 0)).apotelesmata;
  };

  test('το σχόλιο αποτυγχάνει μία φορά → επανάληψη, πλήρες ίχνος, κανονικό «✅»', async () => {
    const { gh, d, anamones } = stisimo();
    xalase(gh, 'sxolio', 1);
    assert.deepEqual(await pataei(d, koumpi('e', 7, SHA)), ['egkrithike']);
    assert.deepEqual(anamones, [ANAMONES_MS[0]]);
    assert.equal(gh.sxolia.length, 1);
    assert.equal(gh.etiketes[0].prosthese, 'egkrithike');
    assert.match(minimata().at(-1), /^✅ Εγκρίθηκε και συγχωνεύτηκε το PR #7/);
  });

  test('το σχόλιο αποτυγχάνει ΠΑΝΤΑ (PR #16) → ετικέτα, κουμπιά, μήνυμα «✅ merge — ⚠️ το ίχνος απέτυχε» και log γίνονται', async () => {
    const { gh, d, log, anamones } = stisimo();
    const prospatheies = xalase(gh, 'sxolio', Infinity);
    assert.deepEqual(await pataei(d, koumpi('e', 7, SHA)), ['egkrithike'], 'ο συγχρονισμός του φακέλου ακολουθεί κανονικά');
    assert.equal(prospatheies(), OLES);
    assert.deepEqual(anamones, [...ANAMONES_MS]);
    assert.ok(anamones.length === 3 && anamones.every((ms, i) => i === 0 || ms > anamones[i - 1]), 'αυξανόμενη αναμονή');
    assert.equal(gh.merges.length, 1, 'το merge δεν επαναλαμβάνεται');
    assert.deepEqual(gh.etiketes, [{ n: 7, prosthese: 'egkrithike', afairese: 'anamoni-egkrisis' }]);
    assert.ok(koumpiaEfygan());
    assert.equal(minimata().length, 1);
    assert.match(minimata()[0], /^✅ merge — ⚠️ το ίχνος απέτυχε: σχόλιο \(gh pr comment: .*TLS handshake timeout\)\nPR #7: Δοκιμή\n/);
    assert.match(log.at(-1), /^\[PR #7\] εγκρίθηκε, merge aaaaaaa — ⚠️ απέτυχαν: σχόλιο$/);
  });

  test('σχόλιο ΚΑΙ ετικέτα αποτυγχάνουν → και τα δύο στο μήνυμα, τα κουμπιά φεύγουν', async () => {
    const { gh, d } = stisimo();
    xalase(gh, 'sxolio', Infinity);
    xalase(gh, 'etiketa', Infinity, { minyma: 'gh pr edit: timeout' });
    assert.deepEqual(await pataei(d, koumpi('e', 7, SHA, 'b')), ['egkrithike']);
    assert.ok(koumpiaEfygan());
    assert.match(minimata()[0], /σχόλιο \(.*\) · ετικέτα \(gh pr edit: timeout\)\nPR #7 \(pagonis-bim\)/);
  });

  test('το σχόλιο έφτασε στο GitHub αλλά χάθηκε η απάντηση → η επανάληψη ΔΕΝ γράφει δεύτερο', async () => {
    const { gh, d } = stisimo();
    xalase(gh, 'sxolio', 1, { eftase: true });
    await pataei(d, koumpi('e', 7, SHA));
    assert.equal(gh.sxolia.length, 1);
    assert.match(minimata()[0], /^✅ Εγκρίθηκε και συγχωνεύτηκε/);
  });

  test('τα κουμπιά δεν φεύγουν με την πρώτη → επανάληψη · «message is not modified» = είχαν ήδη φύγει', async () => {
    const a = stisimo();
    // 1η = «⏳ σε εξέλιξη» (η αποτυχία της δεν σταματά τίποτα), 2η = το βήμα του ίχνους που αποτυγχάνει, 3η = η επανάληψή του
    tgSfalmata = { editMessageReplyMarkup: ['Bad Gateway', 'Bad Gateway'] };
    await pataei(a.d, koumpi('e', 7, SHA));
    assert.equal(kliseis.filter(k => k.methodos === 'editMessageReplyMarkup').length, 3);
    assert.deepEqual(a.anamones, [ANAMONES_MS[0]]);
    assert.ok(koumpiaEfygan());
    assert.match(minimata().at(-1), /^✅ Εγκρίθηκε/);

    const b = stisimo();
    tgSfalmata = { editMessageReplyMarkup: ['Bad Request: message is not modified'] };
    await pataei(b.d, koumpi('e', 7, SHA));
    assert.deepEqual(b.anamones, []);
    assert.match(minimata().at(-1), /^✅ Εγκρίθηκε/);
  });

  test('το μήνυμα αποτυγχάνει → επανάληψη· αν αποτύχει πάντα, το ίχνος και το log μένουν πλήρη', async () => {
    const a = stisimo();
    tgSfalmata = { sendMessage: ['Bad Gateway', 'Bad Gateway'] };
    await pataei(a.d, koumpi('e', 7, SHA));
    assert.equal(minimata().length, 3);

    const b = stisimo();
    tgApotyxia = true;
    assert.deepEqual(await pataei(b.d, koumpi('e', 7, SHA)), ['egkrithike']);
    assert.equal(b.gh.sxolia.length + b.gh.etiketes.length, 2);
    assert.match(b.log.at(-1), /εγκρίθηκε, merge aaaaaaa — ⚠️ απέτυχαν: μήνυμα$/);
  });

  test('διπλό πάτημα με ίχνος που απέτυχε → ένα merge, το δεύτερο «έχει ήδη συγχωνευθεί» με γραμμή στο log', async () => {
    const { gh, d, log } = stisimo();
    xalase(gh, 'sxolio', Infinity);
    xalase(gh, 'etiketa', Infinity);
    assert.deepEqual(await pataei(d, koumpi('e', 7, SHA), koumpi('e', 7, SHA)), ['egkrithike', 'idi']);
    assert.equal(gh.merges.length, 1);
    assert.equal(log.at(-1), '[PR #7] πάτημα «Εγκρίνω» χωρίς ενέργεια: έχει ήδη συγχωνευθεί');
  });

  test('log: παλιό μήνυμα (nea-ekdosi), άγνωστος λογαριασμός, άγνωστο κουμπί', async () => {
    const { d, log } = stisimo({ sha: SHA2 });
    assert.deepEqual(await pataei(d, koumpi('a', 7, SHA, 'b')), ['nea-ekdosi']);
    assert.deepEqual(log.splice(0), ['[PR #7 (pagonis-bim)] πάτημα «Απορρίπτω» χωρίς ενέργεια: παλιό μήνυμα (aaaaaaa, τώρα bbbbbbb)· στέλνω νέο']);

    ouraUpdates.push(patima(koumpi('e', 7, SHA), XENOS));
    assert.deepEqual((await gyros(d, 0, 0)).apotelesmata, ['agnostos']);
    assert.equal(log.length, 1);
    assert.match(log.splice(0)[0], /άγνωστο λογαριασμό 999999/);

    assert.deepEqual(await pataei(d, 'e:7:xyz\nψεύτικη γραμμή'), ['akyro']);
    assert.deepEqual(log, ['✗ άγνωστο κουμπί: "e:7:xyz\\nψεύτικη γραμμή"'], 'μία γραμμή, χωρίς αλλαγή γραμμής από τα δεδομένα');
  });

  test('log: η γραμμή «✗ ενημέρωση N» γράφει και repo#n (και χωρίς κουμπί δεν σπάει)', async () => {
    const { gh, d, log } = stisimo();
    gh.pr = () => { throw new Error('gh pr view: timeout'); };
    assert.deepEqual(await pataei(d, koumpi('e', 16, SHA), koumpi('e', 37, SHA, 'b')), ['sfalma', 'sfalma']);
    assert.match(log[0], /^✗ ενημέρωση \d+ \(YorgosPag\/pagonis-elegxoi#16\): gh pr view: timeout$/);
    assert.match(log[1], /^✗ ενημέρωση \d+ \(YorgosPag\/pagonis-bim#37\): /);
    tgApotyxia = true;
    ouraUpdates.push({ update_id: 5, message: { chat: { id: Number(GIORGOS) }, text: '/start' } });
    await gyros(d, 0, 0);
    assert.match(log.at(-1), /^✗ ενημέρωση 5: Telegram sendMessage/);
  });
});

describe('ΥΠΟΔ-02: μοναδικά ονόματα jobs σε όλα τα workflows', () => {
  test('το REST check-runs δεν έχει workflow· διπλό όνομα job θα έκρυβε κόκκινο', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const fak = new URL('../../.github/workflows/', import.meta.url);
    const onomata = new Map();
    for (const f of readdirSync(fak).filter(x => /\.ya?ml$/.test(x))) {
      const grammes = readFileSync(new URL(f, fak), 'utf8').split(/\r?\n/);
      const arxi = grammes.findIndex(g => /^jobs:\s*$/.test(g));
      if (arxi < 0) continue;
      let job = null;
      for (const g of grammes.slice(arxi + 1)) {
        if (/^[^\s#]/.test(g)) break;
        const m = /^ {2}([A-Za-z0-9_-]+):\s*(#.*)?$/.exec(g);
        if (m) { job = m[1]; onomata.set(`${f}#${job}`, job); continue; }
        const n = /^ {4}name:\s*['"]?([^'"#]+?)['"]?\s*(#.*)?$/.exec(g);
        if (n && job) onomata.set(`${f}#${job}`, n[1]);
      }
    }
    const metrisi = {};
    for (const [pou, on] of onomata) (metrisi[on] ||= []).push(pou);
    const diplA = Object.entries(metrisi).filter(([, p]) => p.length > 1);
    assert.ok(onomata.size > 0, 'βρέθηκαν jobs');
    assert.deepEqual(diplA, [], 'διπλά ονόματα jobs');
  });
});

// Bot εγκρίσεων: το κουμπί αποκρίνεται ΑΜΕΣΑ (log 23/12: κάθε gh ~11'', «query is too old», τα κουμπιά δεν έφευγαν).
describe('απόκριση του κουμπιού: «Ελήφθη», «⏳ σε εξέλιξη», κατάληξη στο μήνυμα, κουμπιά ξανά σε αποτυχία', () => {
  /** Οι κλήσεις προς Telegram / gh με τη σειρά τους (χωρίς το getUpdates). */
  const seira = () => kliseis.filter(k => k.methodos !== 'getUpdates').map(k => k.methodos);
  const ghTimeout = () => { throw new Error('gh pr view: spawnSync gh ETIMEDOUT'); };

  test('έγκυρο πάτημα → 1η κλήση η απάντηση «Ελήφθη — ελέγχω…», 2η τα κουμπιά «⏳ σε εξέλιξη», ΜΕΤΑ το gh· τέλος «✅ συγχωνεύθηκε»', async () => {
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    assert.deepEqual((await gyros(deps(gh), 0, 0)).apotelesmata, ['egkrithike']);
    assert.deepEqual(seira().slice(0, 3), ['answerCallbackQuery', 'editMessageReplyMarkup', 'gh:pr'], seira().join(' → '));
    assert.match(apantiseis()[0], /^Ελήφθη — ελέγχω… \(«Εγκρίνω» για το PR #7\)$/);
    const [proodos] = allagesKoumpion();
    assert.equal(apofaseis(proodos), 0, 'κανένα κουμπί απόφασης όσο τρέχει');
    assert.deepEqual(endeixeis(proodos), ['⏳ σε εξέλιξη: «Εγκρίνω»']);
    assert.deepEqual(endeixeis(allagesKoumpion().at(-1)), ['✅ συγχωνεύθηκε']);
    assert.ok(koumpiaEfygan());
  });

  test('«Απορρίπτω» → «⏳ σε εξέλιξη: «Απορρίπτω»» και τέλος «❌ απορρίφθηκε»', async () => {
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima(koumpi('a', 7, SHA)));
    assert.deepEqual((await gyros(deps(gh), 0, 0)).apotelesmata, ['aporrifthike']);
    assert.deepEqual(endeixeis(allagesKoumpion()[0]), ['⏳ σε εξέλιξη: «Απορρίπτω»']);
    assert.deepEqual(endeixeis(allagesKoumpion().at(-1)), ['❌ απορρίφθηκε']);
  });

  test('το gh κρεμά (ETIMEDOUT) → η απάντηση έχει ήδη φύγει· τα κουμπιά ΞΑΝΑΜΠΑΙΝΟΥΝ με «✗ απέτυχε: …»', async () => {
    const gh = fakeGh(neoPR());
    gh.pr = ghTimeout;
    const log = [];
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    assert.deepEqual((await gyros({ ...deps(gh), log: m => log.push(m) }, 0, 0)).apotelesmata, ['sfalma']);
    amesiApantisi();
    const telos = allagesKoumpion().at(-1);
    assert.equal(apofaseis(telos), 2, 'ξανά «Εγκρίνω» και «Απορρίπτω»');
    assert.deepEqual(telos.inline_keyboard.slice(1), pliktrologio(7, SHA).inline_keyboard, 'τα κουμπιά της ΙΔΙΑΣ έκδοσης');
    assert.match(endeixeis(telos)[0], /^✗ απέτυχε: gh pr view: spawnSync gh ETIMEDOUT/);
    assert.ok(endeixeis(telos)[0].length <= 60);
    assert.match(log.join('\n'), /ETIMEDOUT/);
    assert.equal(gh.merges.length, 0);
  });

  test('το merge αποτυγχάνει οριστικά → μήνυμα «✗ … το merge απέτυχε» και τα κουμπιά ξανά, με τον λόγο', async () => {
    const gh = fakeGh(neoPR());
    gh.merge = () => { throw new Error('Pull request is not mergeable: conflict'); };
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    assert.deepEqual((await gyros({ ...deps(gh), perimene: async () => {} }, 0, 0)).apotelesmata, ['sfalma']);
    assert.match(minimata().at(-1), /^✗ PR #7: το merge απέτυχε — Pull request is not mergeable/);
    assert.ok(koumpiaMenoun());
    assert.match(endeixeis(allagesKoumpion().at(-1))[0], /^✗ απέτυχε: Pull request is not mergeable/);
  });

  test('η έγκριση περιμένει τον Claude → «⏳ σε εξέλιξη» και μετά ΞΑΝΑ τα ίδια κουμπιά (για «Απορρίπτω»)', async () => {
    const gh = fakeGh(neoPR({ etiketes: ['anamoni-egkrisis'] }));
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    assert.deepEqual((await gyros(deps(gh), 0, 0)).apotelesmata, ['anamoni-claude']);
    assert.equal(allagesKoumpion().length, 2);
    assert.deepEqual(allagesKoumpion().at(-1), pliktrologio(7, SHA));
  });

  test('πάτημα σε ΠΑΛΙΟ sha → τα κουμπιά του παλιού μηνύματος φεύγουν με «🔁 αντικαταστάθηκε από νέο»· νέο μήνυμα με τη νέα έκδοση', async () => {
    const gh = fakeGh(neoPR({ sha: SHA2 }));
    ouraUpdates.push(patima(koumpi('e', 7, SHA)));
    assert.deepEqual((await gyros(deps(gh), 0, 0)).apotelesmata, ['nea-ekdosi']);
    const palio = allagesKoumpion().at(-1);
    assert.equal(apofaseis(palio), 0);
    assert.deepEqual(endeixeis(palio), ['🔁 αντικαταστάθηκε από νέο']);
    const neo = kliseis.find(k => k.methodos === 'sendMessage');
    assert.deepEqual(neo.soma.reply_markup, pliktrologio(7, SHA2));
    assert.equal(gh.merges.length, 0);
  });

  test('πάτημα στο κουμπί-ένδειξη → απάντηση, καμία κλήση στο GitHub, καμία αλλαγή στο μήνυμα', async () => {
    const gh = fakeGh(neoPR());
    ouraUpdates.push(patima(PLIROFORIA));
    assert.deepEqual((await gyros(deps(gh), 0, 0)).apotelesmata, ['pliroforia']);
    assert.deepEqual(seira(), ['answerCallbackQuery']);
    assert.deepEqual(gh.repos, []);
    assert.equal(diavaseKoumpi(PLIROFORIA), null, 'η ένδειξη δεν διαβάζεται ποτέ ως απόφαση');
  });

  test('ghCli: όριο χρόνου ως παράμετρος· η ανάγνωση του PR ξαναδοκιμάζεται ΜΙΑ φορά μετά από λήξη χρόνου', () => {
    const view = JSON.stringify({ state: 'OPEN', headRefOid: SHA, headRefName: 'x', title: 't', url: 'u', labels: [], statusCheckRollup: [], changedFiles: 1 });
    const kremasmeno = { status: null, stdout: '', stderr: '', error: new Error('spawnSync gh ETIMEDOUT') };
    const pseftiko = apantiseis => {
      const k = [];
      return { k, trexe: (entoli, args, o) => { k.push({ args, o }); return apantiseis.shift() ?? { status: 0, stdout: view, stderr: '' }; } };
    };
    // 1η λήξη χρόνου, 2η επιτυχία, με το όριο που δόθηκε
    let p = pseftiko([kremasmeno]);
    assert.equal(ghCli(REPO, p.trexe, { orioMs: 90_000 }).pr(7).sha, SHA);
    assert.equal(p.k.length, 2);
    assert.deepEqual(p.k.map(x => x.o.timeout), [90_000, 90_000]);
    // δύο λήξεις → σφάλμα (μία μόνο επανάληψη)
    p = pseftiko([kremasmeno, kremasmeno]);
    assert.throws(() => ghCli(REPO, p.trexe).pr(7), /ETIMEDOUT/);
    assert.equal(p.k.length, 2);
    assert.equal(p.k[0].o.timeout, ORIO_GH_MS);
    // οριστικό σφάλμα (π.χ. δεν υπάρχει το PR) → καμία επανάληψη
    p = pseftiko([{ status: 1, stdout: '', stderr: 'GraphQL: Could not resolve to a PullRequest' }]);
    assert.throws(() => ghCli(REPO, p.trexe).pr(7), /Could not resolve/);
    assert.equal(p.k.length, 1);
    // οι ΕΓΓΡΑΦΕΣ δεν ξαναστέλνονται τυφλά από το ghCli (έχουν δικό τους έλεγχο «έγινε ήδη;»)
    p = pseftiko([kremasmeno]);
    assert.throws(() => ghCli(REPO, p.trexe).sxolio(7, 'x'), /ETIMEDOUT/);
    assert.equal(p.k.length, 1);
  });

  test('orioGhApoRythmiseis: `orio_gh_s` του αρχείου ρυθμίσεων, αλλιώς 60\'\'· παράλογες τιμές αγνοούνται', () => {
    assert.equal(ORIO_GH_MS, 60_000);
    assert.equal(orioGhApoRythmiseis({ chat_id: '1' }), ORIO_GH_MS);
    assert.equal(orioGhApoRythmiseis({ orio_gh_s: 90 }), 90_000);
    assert.equal(orioGhApoRythmiseis({ orio_gh_s: '45' }), 45_000);
    for (const kako of [0, -1, 2, 10_000, 'x', null]) assert.equal(orioGhApoRythmiseis({ orio_gh_s: kako }), ORIO_GH_MS, String(kako));
    assert.equal(orioGhApoRythmiseis(undefined), ORIO_GH_MS);
  });
});
