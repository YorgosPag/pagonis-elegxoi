// Δοκιμές της ΠΥΛΗ-04: έγκριση σε αναμονή («ένα Εγκρίνω φτάνει»), merge με επανάληψη, εντολές προς τη λωρίδα.
// Ψεύτικο Telegram (συνάρτηση) και ψεύτικο gh: καμία κλήση στο πραγματικό Telegram ή στο GitHub.
//   node --test scripts/__tests__/pyli04.test.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { apofasi, grammi } from '../anamoni_apofasis.mjs';
import {
  ORIO_ELEGXOU_MS, ORIO_LIXIS_MS, egkyriAnamoni, krisi, mnimiAnamononSeArxeio, mnimiAnamononStiMnimi,
} from '../egkriseis_anamoni.mjs';
import { ERGASIA_TELEGRAM, REPO, koumpi, simansiEntolis, synopsiElegxon } from '../egkriseis_koina.mjs';
import { ANAMONES_MERGE_MS, elegxeAnamones, gyros, prosorinoSfalma } from '../egkriseis_telegram.mjs';

const BIM = 'YorgosPag/pagonis-bim';
const GIORGOS = '111111';
const SHA = 'a'.repeat(40);
const SHA2 = 'b'.repeat(40);
const ELEGXTHIKE = 'elegxthike-claude';
const XORIS = ['anamoni-egkrisis'];
const PRASINOI = [
  { name: 'gitleaks', status: 'COMPLETED', conclusion: 'SUCCESS' },
  { name: 'dokimes', status: 'COMPLETED', conclusion: 'SUCCESS' },
  { name: ERGASIA_TELEGRAM, status: 'IN_PROGRESS', conclusion: null },
];
const TREXOUN = [{ name: 'dokimes', status: 'IN_PROGRESS', conclusion: null }];
const KOKKINOI = [...PRASINOI, { name: 'syntaxi', status: 'COMPLETED', conclusion: 'FAILURE' }];

/** Ένα στήσιμο: PR χωρίς ετικέτα Claude, ψεύτικο gh / Telegram, ρολόι που το κινεί η δοκιμή. */
function stisimo(o = {}) {
  const pr = {
    state: 'OPEN', sha: SHA, klados: 'ergasia-01', titlos: 'Δοκιμή', url: 'https://github.com/x/y/pull/7',
    etiketes: [...XORIS], elegxoi: PRASINOI, ...o,
  };
  const gh = { merges: [], mergesRest: [], sxolia: [], etiketes: [], claude: null };
  gh.pr = () => ({ ...pr, etiketes: [...pr.etiketes] });
  gh.merge = (n, sha) => { gh.merges.push({ n, sha }); pr.state = 'MERGED'; };
  gh.sxolio = (n, k) => { gh.sxolia.push(k); };
  gh.exeiSxolio = (n, k) => gh.sxolia.includes(k);
  gh.etiketa = (n, prosthese, afairese) => {
    gh.etiketes.push(prosthese);
    pr.etiketes = [...pr.etiketes.filter(e => e !== afairese), prosthese];
  };
  gh.apofasiClaude = () => gh.claude || { eidos: 'ANAMONI', sha: pr.sha };
  const tgKliseis = [], oura = [], log = [], anamonesMs = [], repos = [];
  const d = {
    chatId: GIORGOS, apofasismena: new Set(), anamones: mnimiAnamononStiMnimi(), ora: 1_000_000,
    gh: repo => { repos.push(repo); return gh; },
    tg: async (methodos, soma) => { tgKliseis.push({ methodos, soma }); return methodos === 'getUpdates' ? oura.splice(0) : true; },
    log: m => log.push(m), perimene: async ms => { anamonesMs.push(ms); },
  };
  d.tora = () => d.ora;
  let uid = 1;
  const pata = async (praxi, sha = SHA, kod = '') => {
    oura.push({ update_id: uid++, callback_query: { id: `cq${uid}`, from: { id: Number(GIORGOS) }, data: koumpi(praxi, 7, sha, kod),
      message: { message_id: 5, chat: { id: Number(GIORGOS) } } } });
    return (await gyros(d, 0, 0)).apotelesmata;
  };
  const minimata = () => tgKliseis.filter(k => k.methodos === 'sendMessage').map(k => k.soma.text);
  const koumpiaEfygan = () => tgKliseis.some(k => k.methodos === 'editMessageReplyMarkup' && k.soma.message_id === 5
    && k.soma.reply_markup.inline_keyboard.length === 0);
  return { pr, gh, d, log, anamonesMs, repos, tgKliseis, pata, minimata, koumpiaEfygan };
}

describe('ΠΥΛΗ-04: ένα «Εγκρίνω» φτάνει — έγκριση σε αναμονή και merge μόλις όλα είναι έτοιμα', () => {
  test('χωρίς ετικέτα Claude → καταγραφή (όχι merge), ίχνος στο PR· μόλις μπει η ετικέτα → merge ΧΩΡΙΣ νέο πάτημα', async () => {
    const t = stisimo();
    assert.deepEqual(await t.pata('e'), ['anamoni-claude']);
    assert.equal(t.gh.merges.length, 0);
    assert.equal(t.d.anamones.oles().length, 1);
    assert.match(t.minimata().at(-1), /^⏳ PR #7: περιμένει τον έλεγχο του Claude\. Δεν έγινε merge\.\n📝 Η έγκρισή σου καταγράφηκε για την έκδοση aaaaaaa\. Λείπει: ο έλεγχος του Claude\. Το merge θα γίνει μόνο του/);
    assert.match(t.gh.sxolia[0], /^Έγκριση σε αναμονή από Γιώργο Παγώνη μέσω Telegram, .* για την έκδοση aaaaaaa/);
    assert.ok(!t.koumpiaEfygan(), 'τα κουμπιά μένουν (για απόρριψη)');

    assert.deepEqual(await elegxeAnamones(t.d), ['anamoni'], 'όσο λείπει η ετικέτα: τίποτα');
    assert.equal(t.gh.merges.length, 0);

    t.pr.etiketes = [...XORIS, ELEGXTHIKE];              // ο Claude έβαλε την ετικέτα
    assert.deepEqual(await elegxeAnamones(t.d), ['egkrithike']);
    assert.deepEqual(t.gh.merges, [{ n: 7, sha: SHA }]);
    assert.equal(t.d.anamones.oles().length, 0);
    assert.match(t.minimata().at(-1), /^✅ Εγκρίθηκε και συγχωνεύτηκε το PR #7/);
    assert.ok(t.gh.sxolia.some(k => /^Εγκρίθηκε από Γιώργο Παγώνη μέσω Telegram/.test(k)));
    assert.deepEqual(t.gh.etiketes, ['egkrithike']);
    assert.ok(t.koumpiaEfygan(), 'τα κουμπιά του αρχικού μηνύματος φεύγουν');
    assert.deepEqual(await elegxeAnamones(t.d), [], 'δεύτερος γύρος: καμία αναμονή, κανένα δεύτερο merge');
    assert.equal(t.gh.merges.length, 1);
  });

  test('δεύτερο πάτημα όσο περιμένει → «είναι ήδη καταγεγραμμένη», ΕΝΑ ίχνος, μία αναμονή', async () => {
    const t = stisimo();
    await t.pata('e');
    assert.deepEqual(await t.pata('e'), ['anamoni-claude']);
    assert.match(t.minimata().at(-1), /📝 Η έγκρισή σου είναι ήδη καταγεγραμμένη για την έκδοση aaaaaaa/);
    assert.equal(t.gh.sxolia.length, 1);
    assert.equal(t.d.anamones.oles().length, 1);
    assert.equal(t.gh.merges.length, 0);
  });

  test('έλεγχοι που τρέχουν ακόμη → καταγραφή· πράσινοι ΧΩΡΙΣ ετικέτα → ακόμη όχι· πράσινοι ΜΕ ετικέτα → merge', async () => {
    const t = stisimo({ elegxoi: TREXOUN });
    assert.deepEqual(await t.pata('e'), ['xoris-elegxous']);
    assert.match(t.minimata().at(-1), /^⏳ PR #7: οι έλεγχοι τρέχουν ακόμη\. Δεν έγινε merge\.\n📝 .*Λείπει: έλεγχοι που τρέχουν ακόμη \(dokimes\) και ο έλεγχος του Claude\./);
    t.pr.elegxoi = PRASINOI;
    assert.deepEqual(await elegxeAnamones(t.d), ['anamoni']);
    assert.equal(t.gh.merges.length, 0, 'πράσινοι έλεγχοι δεν φτάνουν χωρίς την ετικέτα (ΠΥΛΗ-01)');
    t.pr.etiketes = [...XORIS, ELEGXTHIKE];
    t.pr.elegxoi = TREXOUN;
    assert.deepEqual(await elegxeAnamones(t.d), ['anamoni']);
    assert.equal(t.gh.merges.length, 0, 'η ετικέτα δεν φτάνει χωρίς πράσινους ελέγχους');
    t.pr.elegxoi = PRASINOI;
    assert.deepEqual(await elegxeAnamones(t.d), ['egkrithike']);
    assert.deepEqual(t.gh.merges, [{ n: 7, sha: SHA }]);
  });

  test('έτοιμο από την αρχή → merge αμέσως, χωρίς αναμονή (όπως πριν)', async () => {
    const t = stisimo({ etiketes: [...XORIS, ELEGXTHIKE] });
    assert.deepEqual(await t.pata('e'), ['egkrithike']);
    assert.equal(t.d.anamones.oles().length, 0);
    assert.equal(t.gh.sxolia.length, 1, 'μόνο το «Εγκρίθηκε», κανένα «σε αναμονή»');
  });

  test('pagonis-bim: η αναμονή κρατά το repository του κουμπιού και το merge γίνεται ΕΚΕΙ', async () => {
    const t = stisimo();
    await t.pata('e', SHA, 'b');
    assert.equal(t.d.anamones.oles()[0].repo, BIM);
    t.pr.etiketes = [...XORIS, ELEGXTHIKE];
    assert.deepEqual(await elegxeAnamones(t.d), ['egkrithike']);
    assert.equal(t.repos.at(-1), BIM);
    assert.match(t.minimata().at(-1), /PR #7 \(pagonis-bim\)/);
  });
});

describe('ΠΥΛΗ-04: κάθε άλλη κατάληξη = ΠΟΤΕ merge, σαφές μήνυμα, η αναμονή σβήνει', () => {
  test('νέο commit (ακόμη και με ετικέτα και πράσινους) → ακύρωση + νέο μήνυμα με κουμπιά της νέας έκδοσης', async () => {
    const t = stisimo();
    await t.pata('e');
    t.pr.sha = SHA2; t.pr.etiketes = [...XORIS, ELEGXTHIKE];
    assert.deepEqual(await elegxeAnamones(t.d), ['nea-ekdosi']);
    assert.equal(t.gh.merges.length, 0);
    assert.equal(t.d.anamones.oles().length, 0);
    const neo = t.tgKliseis.filter(k => k.methodos === 'sendMessage').at(-1).soma;
    assert.match(neo.text, /^🔔 Το PR #7 πήρε νέο commit· η έγκρισή σου για την έκδοση aaaaaaa ακυρώθηκε/);
    assert.equal(neo.reply_markup.inline_keyboard[0][0].callback_data, koumpi('e', 7, SHA2));
    assert.ok(t.koumpiaEfygan(), 'τα παλιά κουμπιά φεύγουν');
  });

  test('οι έλεγχοι κοκκίνισαν → ακύρωση, εντολή-σχόλιο με σήμανση για τη λωρίδα, μήνυμα με τα ονόματα', async () => {
    const t = stisimo({ elegxoi: TREXOUN });
    await t.pata('e');
    t.pr.elegxoi = KOKKINOI; t.pr.etiketes = [...XORIS, ELEGXTHIKE];
    assert.deepEqual(await elegxeAnamones(t.d), ['kokkinoi']);
    assert.equal(t.gh.merges.length, 0);
    assert.equal(t.d.anamones.oles().length, 0);
    assert.ok(t.gh.sxolia.at(-1).startsWith(`${simansiEntolis('kokkinoi', SHA)}\nΟι έλεγχοι δεν πέρασαν: syntaxi.`));
    assert.match(t.minimata().at(-1), /^⚠️ PR #7: Οι έλεγχοι δεν πέρασαν \(❌ δεν πέρασαν: syntaxi\)\. Η έγκρισή σου σε αναμονή ακυρώθηκε· δεν έγινε merge\.\n📌 Η εντολή διόρθωσης γράφτηκε στο PR/);
  });

  test('πάτημα με ήδη κόκκινους ελέγχους → καμία αναμονή, εντολή στη λωρίδα ΜΙΑ φορά ακόμη και σε διπλό πάτημα', async () => {
    const t = stisimo({ elegxoi: KOKKINOI });
    assert.deepEqual(await t.pata('e'), ['kokkinoi']);
    assert.deepEqual(await t.pata('e'), ['kokkinoi']);
    assert.equal(t.d.anamones.oles().length, 0);
    assert.equal(t.gh.sxolia.length, 1);
    assert.match(t.minimata().at(-1), /^⚠️ PR #7: Οι έλεγχοι δεν πέρασαν.*Δεν έγινε merge\.\n📌/);
  });

  test('ο Claude ζήτησε αλλαγές για αυτή την έκδοση → ακύρωση με μήνυμα· σήμανση άλλης έκδοσης δεν μετρά', async () => {
    const t = stisimo();
    await t.pata('e');
    t.gh.claude = { eidos: 'ALLAGES', sha: SHA2, url: 'https://x/palio' };
    assert.deepEqual(await elegxeAnamones(t.d), ['anamoni']);
    t.gh.claude = { eidos: 'ALLAGES', sha: SHA, url: 'https://x/sxolio' };
    assert.deepEqual(await elegxeAnamones(t.d), ['allages']);
    assert.equal(t.gh.merges.length, 0);
    assert.equal(t.d.anamones.oles().length, 0);
    assert.match(t.minimata().at(-1), /^🔎 PR #7: ο Claude ζήτησε αλλαγές\..*\nhttps:\/\/x\/sxolio$/s);
  });

  test('η ανάγνωση της απόφασης του Claude αποτυγχάνει → μένει σε αναμονή (ούτε merge ούτε ακύρωση)', async () => {
    const t = stisimo();
    await t.pata('e');
    t.gh.apofasiClaude = () => { throw new Error('gh api: timeout'); };
    assert.deepEqual(await elegxeAnamones(t.d), ['anamoni']);
    assert.equal(t.d.anamones.oles().length, 1);
    assert.match(t.log.join('\n'), /ανάγνωση απόφασης Claude: gh api: timeout/);
  });

  test('το PR έκλεισε · συγχωνεύτηκε αλλού · απορρίφθηκε → η αναμονή σβήνει χωρίς merge από το bot', async () => {
    for (const [allagi, eidos, minima] of [
      [pr => { pr.state = 'CLOSED'; }, 'kleisto', /^⚠️ Το PR #7 έκλεισε χωρίς merge/],
      [pr => { pr.state = 'MERGED'; }, 'idi', /^ℹ️ Το PR #7 συγχωνεύτηκε με άλλον τρόπο/],
      [pr => { pr.etiketes = ['aporrifthike']; }, 'aporrifthike-idi', null],
    ]) {
      const t = stisimo();
      await t.pata('e');
      const prin = t.minimata().length;
      allagi(t.pr);
      assert.deepEqual(await elegxeAnamones(t.d), [eidos]);
      assert.equal(t.gh.merges.length, 0, eidos);
      assert.equal(t.d.anamones.oles().length, 0, eidos);
      if (minima) assert.match(t.minimata().at(-1), minima); else assert.equal(t.minimata().length, prin, 'χωρίς δεύτερο μήνυμα');
    }
  });

  test('«Απορρίπτω» μετά από «Εγκρίνω» σε αναμονή → η αναμονή ακυρώνεται· ετικέτα μετά δεν φέρνει merge', async () => {
    const t = stisimo();
    await t.pata('e');
    assert.deepEqual(await t.pata('a'), ['aporrifthike']);
    assert.equal(t.d.anamones.oles().length, 0);
    t.pr.etiketes = [...t.pr.etiketes, ELEGXTHIKE];
    assert.deepEqual(await elegxeAnamones(t.d), []);
    assert.equal(t.gh.merges.length, 0);
  });

  test('30′ χωρίς έλεγχο Claude → ΕΝΑ μήνυμα + αίτημα-σχόλιο στο PR, η αναμονή μένει· 24 ώρες → λήγει με μήνυμα', async () => {
    const t = stisimo();
    await t.pata('e');
    t.d.ora += ORIO_ELEGXOU_MS - 1;
    assert.deepEqual(await elegxeAnamones(t.d), ['anamoni']);
    t.d.ora += 2;
    assert.deepEqual(await elegxeAnamones(t.d), ['ypenthymisi']);
    assert.match(t.minimata().at(-1), /^⏰ PR #7: το έχεις εγκρίνει, αλλά ο έλεγχος του Claude δεν έχει γίνει εδώ και 30′\. Το αίτημα ελέγχου γράφτηκε στο PR\./);
    assert.ok(t.gh.sxolia.at(-1).startsWith(`${simansiEntolis('elegxos-claude', SHA)}\nΖητείται έλεγχος Claude`));
    const plithos = t.minimata().length;
    assert.deepEqual(await elegxeAnamones(t.d), ['anamoni'], 'η υπενθύμιση δεν επαναλαμβάνεται');
    assert.equal(t.minimata().length, plithos);
    assert.equal(t.d.anamones.oles().length, 1);
    t.d.ora += ORIO_LIXIS_MS;
    assert.deepEqual(await elegxeAnamones(t.d), ['lixi']);
    assert.match(t.minimata().at(-1), /^⌛ PR #7: η έγκρισή σου σε αναμονή έληξε μετά από 24 ώρες \(έλειπε: ο έλεγχος του Claude\)/);
    assert.equal(t.d.anamones.oles().length, 0);
    assert.equal(t.gh.merges.length, 0);
    assert.ok(!t.koumpiaEfygan(), 'τα κουμπιά μένουν για νέο πάτημα');
  });

  test('το Telegram αποτυγχάνει στο μήνυμα της κατάληξης → η αναμονή ΔΕΝ σβήνει σιωπηλά· ξαναδοκιμάζει στον επόμενο γύρο', async () => {
    const t = stisimo();
    await t.pata('e');
    t.pr.state = 'CLOSED';
    const kanoniko = t.d.tg;
    t.d.tg = async (m, s) => { if (m === 'sendMessage') throw new Error('Telegram sendMessage: δεν απάντησε'); return kanoniko(m, s); };
    assert.deepEqual(await elegxeAnamones(t.d), ['sfalma']);
    assert.equal(t.d.anamones.oles().length, 1);
    t.d.tg = kanoniko;
    assert.deepEqual(await elegxeAnamones(t.d), ['kleisto']);
    assert.equal(t.d.anamones.oles().length, 0);
  });
});

describe('ΠΥΛΗ-04 (2)(5): merge με επανάληψη μόνο για προσωρινά σφάλματα · χαμένη απάντηση ≠ «απέτυχε»', () => {
  const GRAPHQL = 'gh pr merge: GraphQL: Something went wrong while executing your query.';
  test('ποια σφάλματα είναι προσωρινά', () => {
    for (const m of [GRAPHQL, 'net/http: TLS handshake timeout', 'read ECONNRESET', 'HTTP 502: Bad Gateway']) assert.equal(prosorinoSfalma(m), true, m);
    for (const m of ['Pull request is not mergeable: the merge commit cannot be cleanly created', 'Head branch was modified', 'HTTP 403', '']) {
      assert.equal(prosorinoSfalma(m), false, m);
    }
  });

  test('προσωρινό σφάλμα του GraphQL → αναμονή και δεύτερη προσπάθεια από το REST με το ΙΔΙΟ sha → «✅»', async () => {
    const t = stisimo({ etiketes: [...XORIS, ELEGXTHIKE] });
    t.gh.merge = () => { throw new Error(GRAPHQL); };
    t.gh.mergeRest = (n, sha) => { t.gh.mergesRest.push({ n, sha }); t.pr.state = 'MERGED'; };
    assert.deepEqual(await t.pata('e'), ['egkrithike']);
    assert.deepEqual(t.gh.mergesRest, [{ n: 7, sha: SHA }]);
    assert.deepEqual(t.anamonesMs, [ANAMONES_MERGE_MS[0]]);
    assert.match(t.minimata().at(-1), /^✅ Εγκρίθηκε και συγχωνεύτηκε/);
  });

  test('το merge έγινε αλλά χάθηκε η απάντηση → «✅» με πλήρες ίχνος, καμία επανάληψη', async () => {
    const t = stisimo({ etiketes: [...XORIS, ELEGXTHIKE] });
    let kliseis = 0;
    t.gh.merge = () => { kliseis++; t.pr.state = 'MERGED'; throw new Error('gh pr merge: net/http: TLS handshake timeout'); };
    assert.deepEqual(await t.pata('e'), ['egkrithike']);
    assert.equal(kliseis, 1);
    assert.deepEqual(t.gh.etiketes, ['egkrithike']);
    assert.match(t.minimata().at(-1), /^✅ Εγκρίθηκε και συγχωνεύτηκε/);
  });

  test('προσωρινό σφάλμα που επιμένει → 1 + 3 προσπάθειες και μετά «✗ το merge απέτυχε»', async () => {
    const t = stisimo({ etiketes: [...XORIS, ELEGXTHIKE] });
    let kliseis = 0;
    t.gh.merge = () => { kliseis++; throw new Error(GRAPHQL); };
    assert.deepEqual(await t.pata('e'), ['sfalma']);
    assert.equal(kliseis, ANAMONES_MERGE_MS.length + 1);
    assert.deepEqual(t.anamonesMs, [...ANAMONES_MERGE_MS]);
    assert.match(t.minimata().at(-1), /^✗ PR #7: το merge απέτυχε — /);
  });

  test('οριστικό σφάλμα (σύγκρουση) σε αναμονή → ΚΑΜΙΑ επανάληψη, εντολή «merge» στη λωρίδα, μήνυμα, η αναμονή σβήνει', async () => {
    const t = stisimo();
    await t.pata('e');
    t.pr.etiketes = [...XORIS, ELEGXTHIKE];
    let kliseis = 0;
    t.gh.merge = () => { kliseis++; throw new Error('gh pr merge: Pull request is not mergeable: the merge commit cannot be cleanly created'); };
    assert.deepEqual(await elegxeAnamones(t.d), ['sfalma']);
    assert.equal(kliseis, 1);
    assert.deepEqual(t.anamonesMs, []);
    assert.equal(t.d.anamones.oles().length, 0);
    assert.ok(t.gh.sxolia.at(-1).startsWith(`${simansiEntolis('merge', SHA)}\nΤο merge της εγκεκριμένης έκδοσης απέτυχε:`));
    assert.match(t.minimata().at(-1), /^✗ PR #7: το merge απέτυχε — .*\nΗ έγκρισή σου σε αναμονή ακυρώθηκε\. 📌 Η εντολή γράφτηκε στο PR/);
  });
});

describe('ΠΥΛΗ-04 (1): «Απορρίπτω» με ίχνος που δεν χάνεται', () => {
  test('το σχόλιο αποτυγχάνει ΠΑΝΤΑ → ετικέτα aporrifthike, κουμπιά, μήνυμα «❌ απόρριψη — ⚠️ το ίχνος απέτυχε: σχόλιο»', async () => {
    const t = stisimo();
    t.gh.sxolio = () => { throw new Error('gh pr comment: TLS handshake timeout'); };
    assert.deepEqual(await t.pata('a'), ['aporrifthike']);
    assert.deepEqual(t.gh.etiketes, ['aporrifthike']);
    assert.ok(t.koumpiaEfygan());
    assert.match(t.minimata().at(-1), /^❌ απόρριψη — ⚠️ το ίχνος απέτυχε: σχόλιο \(gh pr comment: TLS handshake timeout\)\nPR #7: Δοκιμή\n/);
    assert.deepEqual(await t.pata('e'), ['idi'], 'μετά την απόρριψη, το «Εγκρίνω» δεν κάνει τίποτα');
  });
});

describe('ΠΥΛΗ-04: η μνήμη των εγκρίσεων σε αναμονή', () => {
  const e = (o = {}) => ({ repo: REPO, kod: '', n: 7, sha: SHA, arxi: 1, ...o });
  test('αρχείο: επιζεί «επανεκκίνησης» · μία αναμονή ανά PR · σβήσιμο', () => {
    const fak = mkdtempSync(join(tmpdir(), 'pyli04-'));
    try {
      const arxeio = join(fak, 'mesa', 'egkriseis_anamoni.json');
      const a = mnimiAnamononSeArxeio(arxeio);
      assert.deepEqual(a.oles(), [], 'χωρίς αρχείο: καμία αναμονή');
      a.vale(e());
      a.vale(e({ repo: BIM, kod: 'b', n: 53 }));
      a.vale(e({ sha: SHA2, arxi: 2 }));                    // νέα έκδοση του ίδιου PR αντικαθιστά την παλιά
      const b = mnimiAnamononSeArxeio(arxeio);              // «νέα διεργασία»
      assert.deepEqual(b.oles().map(x => `${x.repo}#${x.n}:${x.sha[0]}`).sort(), [`${BIM}#53:a`, `${REPO}#7:b`]);
      b.svise(REPO, 7);
      assert.deepEqual(mnimiAnamononSeArxeio(arxeio).oles().map(x => x.n), [53]);
      assert.ok(Array.isArray(JSON.parse(readFileSync(arxeio, 'utf8'))));
    } finally { rmSync(fak, { recursive: true, force: true }); }
  });

  test('χαλασμένο ή ξένο περιεχόμενο = καμία αναμονή (ασφαλές από προεπιλογή)', () => {
    const fak = mkdtempSync(join(tmpdir(), 'pyli04-'));
    try {
      const arxeio = join(fak, 'a.json');
      writeFileSync(arxeio, '{ χαλασμένο');
      assert.deepEqual(mnimiAnamononSeArxeio(arxeio).oles(), []);
      writeFileSync(arxeio, JSON.stringify([
        e({ repo: 'kapoios/allo' }), e({ kod: 'b' }), e({ n: 0 }), e({ n: '7' }), e({ sha: 'abc' }), e({ arxi: null }), null, 'x', e({ n: 9 }),
      ]));
      assert.deepEqual(mnimiAnamononSeArxeio(arxeio).oles().map(x => x.n), [9]);
      assert.throws(() => mnimiAnamononStiMnimi().vale(e({ repo: 'kapoios/allo' })), /άκυρη έγκριση/);
      assert.equal(egkyriAnamoni(e({ repo: BIM, kod: 'b' })), true);
    } finally { rmSync(fak, { recursive: true, force: true }); }
  });

  test('η κρίση: «έτοιμο» ΜΟΝΟ με ίδιο sha, πράσινους ελέγχους και περασμένη πύλη Claude', () => {
    const pr = (o = {}) => ({ state: 'OPEN', sha: SHA, klados: 'x', etiketes: [ELEGXTHIKE], elegxoi: PRASINOI, ...o });
    assert.equal(krisi(e(), pr(), 2).eidos, 'etoimo');
    assert.equal(krisi(e(), pr({ etiketes: [] }), 2).eidos, 'anamoni');
    assert.equal(krisi(e(), pr({ elegxoi: TREXOUN }), 2).eidos, 'anamoni');
    assert.equal(krisi(e(), pr({ elegxoi: [] }), 2).eidos, 'anamoni', 'χωρίς ελέγχους: ποτέ έτοιμο');
    assert.equal(krisi(e(), pr({ elegxoi: KOKKINOI }), 2).eidos, 'kokkinoi');
    assert.equal(krisi(e(), pr({ sha: SHA2 }), 2).eidos, 'nea-ekdosi');
    assert.equal(krisi(e(), pr({ state: 'CLOSED' }), 2).eidos, 'kleisto');
    assert.equal(krisi(e(), pr({ state: undefined }), 2).eidos, 'kleisto', 'άγνωστη κατάσταση: ποτέ έτοιμο');
    assert.equal(krisi(e(), pr({ etiketes: [ELEGXTHIKE, 'aporrifthike'] }), 2).eidos, 'aporrifthike');
    assert.equal(krisi(e(), pr(), 2 + ORIO_LIXIS_MS).eidos, 'etoimo', 'έτοιμο κερδίζει τη λήξη: ίδια έκδοση, ίδια πύλη');
    assert.equal(krisi(e(), pr({ etiketes: [] }), 2 + ORIO_LIXIS_MS).eidos, 'lixi');
    // εξαίρεση ΠΥΛΗ-02: kanonas/ με αρχεία μόνο στο mitroo/ δεν θέλει ετικέτα
    assert.equal(krisi(e(), pr({ klados: 'kanonas/k-1', etiketes: [], diadromes: ['mitroo/K-001.md'] }), 2).eidos, 'etoimo');
    assert.equal(krisi(e(), pr({ klados: 'kanonas/k-1', etiketes: [], diadromes: null }), 2).eidos, 'anamoni');
  });
});

describe('ΠΥΛΗ-04 (3): έλεγχος με συμπέρασμα μετρά ως τελειωμένος, ακόμη κι αν το status έμεινε in_progress', () => {
  test('in_progress + conclusion success → πράσινο · in_progress χωρίς συμπέρασμα → τρέχει · ώρα «0001-…» δεν μετρά', () => {
    assert.equal(synopsiElegxon([{ name: 'syntaxi', status: 'in_progress', conclusion: 'success', completed_at: '2026-12-17T15:50:00Z' }]).katastasi, 'prasino');
    assert.equal(synopsiElegxon([{ name: 'syntaxi', status: 'IN_PROGRESS', conclusion: 'FAILURE' }]).katastasi, 'kokkino');
    assert.equal(synopsiElegxon([{ name: 'syntaxi', status: 'IN_PROGRESS', conclusion: '' }]).katastasi, 'trexei');
    assert.equal(synopsiElegxon([{ name: 'syntaxi', status: 'IN_PROGRESS', conclusion: '', completedAt: '0001-01-01T00:00:00Z' }]).katastasi, 'trexei');
    assert.equal(synopsiElegxon([{ name: 'syntaxi', status: 'IN_PROGRESS', conclusion: null, completedAt: '2026-12-17T15:50:00Z' }]).katastasi, 'kokkino',
      'τελειωμένος χωρίς συμπέρασμα δεν είναι επιτυχία');
  });
});

describe('ΠΥΛΗ-04: η λωρίδα μαθαίνει την εντολή του bot (anamoni_apofasis.mjs)', () => {
  const pr = (o = {}) => ({ state: 'open', head: { sha: SHA }, labels: [], ...o });
  const sx = (body, created_at, o = {}) => ({ body, created_at, html_url: `https://x/${created_at}`, author_association: 'OWNER', ...o });
  const claude = (ap, sha = SHA) => `<!-- elegxos-claude apofasi=${ap} sha=${sha} -->\nκείμενο`;

  test('εντολή για το τρέχον head → «ΕΝΤΟΛΗ τι=… sha=… σχόλιο=<url>»', () => {
    const a = apofasi(pr(), [sx(`${simansiEntolis('kokkinoi', SHA)}\nΟι έλεγχοι δεν πέρασαν: ruff.`, '1')]);
    assert.deepEqual(a, { eidos: 'ENTOLI', ti: 'kokkinoi', sha: SHA, url: 'https://x/1' });
    assert.equal(grammi(a), `ΕΝΤΟΛΗ τι=kokkinoi sha=${SHA} σχόλιο=https://x/1`);
    assert.equal(apofasi(pr(), [sx(`${simansiEntolis('merge', SHA)}\nx`, '1')]).ti, 'merge');
  });

  test('παλιό sha · αίτημα προς τον Claude · άγνωστο είδος · σχόλιο μη μέλους → δεν είναι εντολή για τη λωρίδα', () => {
    assert.equal(apofasi(pr(), [sx(`${simansiEntolis('kokkinoi', SHA2)}\nx`, '1')]).eidos, 'ANAMONI');
    assert.equal(apofasi(pr(), [sx(`${simansiEntolis('elegxos-claude', SHA)}\nx`, '1')]).eidos, 'ANAMONI');
    assert.equal(apofasi(pr(), [sx(`${simansiEntolis('svise-ta-ola', SHA)}\nx`, '1')]).eidos, 'ANAMONI');
    assert.equal(apofasi(pr(), [sx(`${simansiEntolis('kokkinoi', SHA)}\nx`, '1', { author_association: 'NONE' })]).eidos, 'ANAMONI');
    assert.equal(apofasi(pr(), [sx(`κείμενο πριν\n${simansiEntolis('kokkinoi', SHA)}`, '1')]).eidos, 'ANAMONI', 'η σήμανση μετρά μόνο στην πρώτη γραμμή');
  });

  test('σειρά: «αλλαγές» του Claude πρώτα · εντολή πριν από το «δεκτό» · merged / κλειστό πάνω από όλα', () => {
    const entoli = sx(`${simansiEntolis('merge', SHA)}\nx`, '3');
    assert.equal(apofasi(pr(), [sx(claude('allages'), '2'), entoli]).eidos, 'ALLAGES');
    assert.equal(apofasi(pr({ labels: [{ name: ELEGXTHIKE }] }), [sx(claude('dekto'), '2'), entoli]).eidos, 'ENTOLI');
    assert.equal(apofasi(pr({ merged: true }), [entoli]).eidos, 'MERGED');
    assert.equal(apofasi(pr({ state: 'closed' }), [entoli]).eidos, 'KLEISTO');
    assert.equal(apofasi(pr({ labels: [{ name: ELEGXTHIKE }] }), [sx(claude('dekto'), '2')]).eidos, 'DEKTO', 'χωρίς εντολή: όπως πριν');
  });
});
