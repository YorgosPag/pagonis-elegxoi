// Δοκιμές της ΠΥΛΗ-04: έγκριση σε αναμονή («ένα Εγκρίνω φτάνει»), merge με επανάληψη, εντολές προς τη λωρίδα.
// Ψεύτικο Telegram (συνάρτηση) και ψεύτικο gh: καμία κλήση στο πραγματικό Telegram ή στο GitHub.
//   node --test scripts/__tests__/pyli04.test.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { akyromenesAnamones, apofasi, grammi } from '../anamoni_apofasis.mjs';
import {
  ANOXI_ROLOGIOU_MS, ORIO_ELEGXOU_MS, ORIO_LIXIS_MS, egkyriAnamoni, krisi, mnimiAnamononSeArxeio, mnimiAnamononStiMnimi,
} from '../egkriseis_anamoni.mjs';
import { ERGASIA_TELEGRAM, REPO, diavaseKoumpi, koumpi, simansiAkyrosis, simansiEntolis, synopsiElegxon } from '../egkriseis_koina.mjs';
import { ANAMONES_MERGE_MS, ORIO_GH_MS, elegxeAnamones, ghCli, gyros, prosorinoSfalma } from '../egkriseis_telegram.mjs';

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
  // όπως το ghDiavase: η απόφαση του Claude ΚΑΙ οι μόνιμες ακυρώσεις από τα σχόλια του PR
  gh.apofasiClaude = () => ({ ...(gh.claude || { eidos: 'ANAMONI', sha: pr.sha }),
    akyromenes: akyromenesAnamones(gh.sxolia.map(body => ({ body, author_association: 'OWNER' }))) });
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
  // η ΤΕΛΕΥΤΑΙΑ αλλαγή των κουμπιών του μηνύματος δεν έχει κανένα κουμπί απόφασης (τα κουμπιά-ενδείξεις δεν μετρούν)
  const koumpiaEfygan = () => {
    const m = tgKliseis.filter(k => k.methodos === 'editMessageReplyMarkup' && k.soma.message_id === 5).at(-1);
    return !!m && !m.soma.reply_markup.inline_keyboard.flat().some(b => diavaseKoumpi(b.callback_data));
  };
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
  test('νέο commit (ακόμη και με ετικέτα και πράσινους) → ακύρωση + νέο μήνυμα χωρίς κουμπιά (ΠΥΛΗ-07)', async () => {
    const t = stisimo();
    await t.pata('e');
    t.pr.sha = SHA2; t.pr.etiketes = [...XORIS, ELEGXTHIKE];
    assert.deepEqual(await elegxeAnamones(t.d), ['nea-ekdosi']);
    assert.equal(t.gh.merges.length, 0);
    assert.equal(t.d.anamones.oles().length, 0);
    const neo = t.tgKliseis.filter(k => k.methodos === 'sendMessage').at(-1).soma;
    assert.match(neo.text, /^🔔 Το PR #7 πήρε νέο commit· η έγκρισή σου για την έκδοση aaaaaaa ακυρώθηκε/);
    assert.equal(neo.reply_markup, undefined, 'τα κουμπιά της νέας έκδοσης τα φέρνει η πύλη μόνο όταν είναι έτοιμη');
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
    assert.equal(krisi(e(), pr(), 1 + ORIO_LIXIS_MS).eidos, 'etoimo', 'ακριβώς 24 ώρες: ισχύει ακόμη');
    assert.equal(krisi(e(), pr(), 2 + ORIO_LIXIS_MS).eidos, 'lixi', 'η λήξη κερδίζει το «έτοιμο»: παλιά έγκριση δεν κάνει ποτέ merge');
    assert.equal(krisi(e(), pr({ elegxoi: KOKKINOI }), 2 + ORIO_LIXIS_MS).eidos, 'lixi', 'ληγμένη έγκριση δεν δίνει εντολή στη λωρίδα');
    assert.equal(krisi(e(), pr({ etiketes: [] }), 2 + ORIO_LIXIS_MS).eidos, 'lixi');
    assert.equal(krisi(e(), pr({ sha: SHA2 }), 2 + ORIO_LIXIS_MS).eidos, 'nea-ekdosi', 'νέα έκδοση / κλειστό λέγονται πριν από τη λήξη');
    // ώρα πατήματος στο μέλλον: δεν θα έληγε ποτέ ⇒ μετρά ως ληγμένη (μικρή ανοχή για διόρθωση ρολογιού)
    assert.equal(krisi(e({ arxi: 1000 + ANOXI_ROLOGIOU_MS }), pr(), 1000).eidos, 'etoimo');
    assert.deepEqual([krisi(e({ arxi: 1001 + ANOXI_ROLOGIOU_MS }), pr(), 1000)].map(x => [x.eidos, x.mellon]), [['lixi', true]]);
    assert.equal(krisi(e({ arxi: Number.MAX_VALUE }), pr(), 1000).eidos, 'lixi');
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

describe('ΠΥΛΗ-04, διορθώσεις μετά τον έλεγχο του Claude (PR #39)', () => {
  const ME = [...XORIS, ELEGXTHIKE];

  test('(1) «Απορρίπτω» σε μήνυμα ΠΑΛΙΟΤΕΡΗΣ έκδοσης σβήνει την έγκριση σε αναμονή και το λέει· η ετικέτα μετά ΔΕΝ φέρνει merge', async () => {
    const t = stisimo();
    assert.deepEqual(await t.pata('e'), ['anamoni-claude']);        // αναμονή για το τρέχον sha (SHA)
    assert.deepEqual(await t.pata('a', SHA2), ['nea-ekdosi']);      // «Απορρίπτω» σε μήνυμα άλλης έκδοσης
    assert.equal(t.d.anamones.oles().length, 0, 'η αναμονή του PR σβήνει για οποιαδήποτε έκδοση');
    assert.match(t.minimata().at(-1), /^🔔 Το PR #7 άλλαξε μετά το μήνυμα· η απόρριψη ΔΕΝ καταγράφηκε για τη νέα έκδοση\. .*\n🗑 Η έγκρισή σου σε αναμονή \(έκδοση aaaaaaa\) ακυρώθηκε\./s);
    assert.ok(t.gh.sxolia.some(k => k.startsWith(`${simansiAkyrosis(1_000_000)}\nΗ έγκριση σε αναμονή για την έκδοση aaaaaaa ακυρώθηκε από Γιώργο Παγώνη`)),
      'μόνιμο ίχνος στο PR, με σήμανση');
    t.pr.etiketes = ME;
    assert.deepEqual(await elegxeAnamones(t.d), []);
    assert.equal(t.gh.merges.length, 0);
  });

  test('(1) «Απορρίπτω» χωρίς αναμονή σε παλιό μήνυμα → όπως πριν («δεν έγινε τίποτα»)· «Εγκρίνω» σε παλιό μήνυμα ΔΕΝ σβήνει την αναμονή', async () => {
    const t = stisimo();
    assert.deepEqual(await t.pata('a', SHA2), ['nea-ekdosi']);
    assert.match(t.minimata().at(-1), /άλλαξε μετά το μήνυμα· δεν έγινε τίποτα\. Νέα έκδοση/);
    await t.pata('e');
    assert.deepEqual(await t.pata('e', SHA2), ['nea-ekdosi']);
    assert.equal(t.d.anamones.oles().length, 1);
  });

  test('(1) «Απορρίπτω» ενώ το GitHub δεν απαντά → η αναμονή σβήνει ΠΡΙΝ από την κλήση και φεύγει μήνυμα', async () => {
    const t = stisimo();
    await t.pata('e');
    const kanoniko = t.gh.pr;
    t.gh.pr = () => { throw new Error('gh pr view: spawnSync gh ETIMEDOUT'); };
    assert.deepEqual(await t.pata('a'), ['sfalma']);
    assert.equal(t.d.anamones.oles().length, 0);
    assert.match(t.minimata().at(-1), /^✗ PR #7: δεν διαβάστηκε από το GitHub .*\n🗑 Η έγκρισή σου σε αναμονή \(έκδοση aaaaaaa\) ακυρώθηκε\./s);
    t.gh.pr = kanoniko; t.pr.etiketes = ME;
    assert.deepEqual(await elegxeAnamones(t.d), []);
    assert.equal(t.gh.merges.length, 0);
  });

  test('(2) έγκριση παλαιότερη των 24 ωρών με ΟΛΑ έτοιμα (υπολογιστής κλειστός 60 ώρες) → λήγει με μήνυμα, ΚΑΝΕΝΑ merge', async () => {
    const t = stisimo();
    await t.pata('e');
    t.pr.etiketes = ME;
    t.d.ora += 60 * 60 * 60_000;
    assert.deepEqual(await elegxeAnamones(t.d), ['lixi']);
    assert.equal(t.gh.merges.length, 0);
    assert.equal(t.d.anamones.oles().length, 0);
    assert.match(t.minimata().at(-1), /^⌛ PR #7: η έγκρισή σου σε αναμονή έληξε μετά από 24 ώρες \(όλα είναι πια έτοιμα, αλλά πέρασαν πάνω από 24 ώρες από το πάτημα\)\. Δεν έγινε merge· πάτα ξανά «Εγκρίνω»/);
    assert.ok(!t.koumpiaEfygan(), 'τα κουμπιά μένουν για το νέο πάτημα');
    assert.deepEqual(await t.pata('e'), ['egkrithike'], 'νέο πάτημα = νέα έγκριση');
  });

  test('(2) ώρα πατήματος στο μέλλον μέσα στο αρχείο → δεν μένει για πάντα: λήγει, χωρίς merge', async () => {
    const t = stisimo({ etiketes: ME });
    t.d.anamones.vale({ repo: REPO, kod: '', n: 7, sha: SHA, arxi: t.d.ora + 10 * ORIO_LIXIS_MS, minima: 5 });
    assert.deepEqual(await elegxeAnamones(t.d), ['lixi']);
    assert.equal(t.gh.merges.length, 0);
    assert.match(t.minimata().at(-1), /η ώρα του πατήματος στο αρχείο είναι στο μέλλον/);
  });

  test('(3) «αλλαγές» του Claude για το ίδιο sha κόβουν το merge ΑΚΟΜΗ ΚΑΙ ΜΕ την ετικέτα — σε αναμονή και σε άμεσο πάτημα', async () => {
    const t = stisimo({ etiketes: ME, elegxoi: TREXOUN });
    assert.deepEqual(await t.pata('e'), ['xoris-elegxous']);
    t.pr.elegxoi = PRASINOI;                                         // όλα «έτοιμα», αλλά ο Claude έγραψε «αλλαγές»
    t.gh.claude = { eidos: 'ALLAGES', sha: SHA, url: 'https://x/sxolio' };
    assert.deepEqual(await elegxeAnamones(t.d), ['allages']);
    assert.equal(t.gh.merges.length, 0);
    assert.equal(t.d.anamones.oles().length, 0);
    assert.match(t.minimata().at(-1), /^🔎 PR #7: ο Claude ζήτησε αλλαγές\./);

    const u = stisimo({ etiketes: ME });
    u.gh.claude = { eidos: 'ALLAGES', sha: SHA, url: 'https://x/sxolio' };
    assert.deepEqual(await u.pata('e'), ['allages']);
    assert.equal(u.gh.merges.length, 0);
    assert.equal(u.d.anamones.oles().length, 0);
    assert.match(u.minimata().at(-1), /^🔎 PR #7: ο Claude ζήτησε αλλαγές για αυτή την έκδοση\. Δεν έγινε merge/);
    u.gh.claude = { eidos: 'ALLAGES', sha: SHA2, url: 'https://x/palio' };   // «αλλαγές» ΑΛΛΗΣ έκδοσης δεν μετρούν
    assert.deepEqual(await u.pata('e'), ['egkrithike']);
  });

  test('(3) η απόφαση του Claude δεν διαβάζεται ενώ όλα είναι έτοιμα → ΟΧΙ merge· καταγραφή και νέα προσπάθεια στον επόμενο γύρο', async () => {
    const t = stisimo({ etiketes: ME });
    const kanoniko = t.gh.apofasiClaude;
    t.gh.apofasiClaude = () => { throw new Error('gh api: timeout'); };
    assert.deepEqual(await t.pata('e'), ['anamoni-claude']);
    assert.equal(t.gh.merges.length, 0);
    assert.match(t.minimata().at(-1), /^⏳ PR #7: δεν διαβάστηκε η απόφαση του Claude .*Λείπει: η ανάγνωση της απόφασης του Claude\./s);
    assert.deepEqual(await elegxeAnamones(t.d), ['anamoni']);
    assert.equal(t.gh.merges.length, 0);
    t.gh.apofasiClaude = kanoniko;
    assert.deepEqual(await elegxeAnamones(t.d), ['egkrithike']);
    assert.equal(t.gh.merges.length, 1);
  });

  /** Μνήμη που το γράψιμό της αποτυγχάνει κατά παραγγελία (EPERM στο rename από antivirus). */
  function mnimiPouSpaei() {
    const m = mnimiAnamononStiMnimi();
    // spaei = δεν γράφεται (EPERM στο rename) · kleidomeno = ούτε διαβάζεται (το κλειδώνει το antivirus)
    const x = { spaei: false, kleidomeno: false,
      oles: () => { if (x.kleidomeno) throw new Error('το αρχείο αναμονών δεν διαβάζεται (EBUSY)'); return m.oles(); },
      vale: e => { if (x.spaei || x.kleidomeno) throw new Error('EPERM: rename'); m.vale(e); },
      svise: (r, n) => { if (x.spaei || x.kleidomeno) throw new Error('EPERM: rename'); return m.svise(r, n); } };
    return x;
  }

  test('(4) το αρχείο δεν γράφεται μετά το merge → ίχνος και «✅» κανονικά· επόμενοι γύροι: ούτε δεύτερο merge ούτε «με άλλον τρόπο»', async () => {
    const t = stisimo();
    t.d.anamones = mnimiPouSpaei();
    await t.pata('e');
    t.pr.etiketes = ME;
    t.d.anamones.spaei = true;
    assert.deepEqual(await elegxeAnamones(t.d), ['egkrithike']);
    assert.equal(t.gh.merges.length, 1);
    assert.deepEqual(t.gh.etiketes, ['egkrithike']);
    assert.match(t.minimata().at(-1), /^✅ Εγκρίθηκε και συγχωνεύτηκε το PR #7/);
    const plithos = t.minimata().length;
    assert.deepEqual(await elegxeAnamones(t.d), ['akyromeni']);
    assert.equal(t.minimata().length, plithos, 'κανένα λάθος μήνυμα');
    assert.equal(t.gh.merges.length, 1);
    t.d.anamones.spaei = false;                                      // το αρχείο ξαναγράφεται → η αναμονή φεύγει
    assert.deepEqual(await elegxeAnamones(t.d), ['akyromeni']);
    assert.deepEqual(await elegxeAnamones(t.d), []);
  });

  test('(4) το bot έπεσε ακριβώς μετά το merge (νέα διεργασία) → γράφει ΤΩΡΑ το ίχνος και «✅», όχι «με άλλον τρόπο»', async () => {
    const t = stisimo({ state: 'MERGED', etiketes: ME });
    t.d.anamones.vale({ repo: REPO, kod: '', n: 7, sha: SHA, arxi: t.d.ora, minima: 5, merge: t.d.ora });
    assert.deepEqual(await elegxeAnamones(t.d), ['egkrithike']);
    assert.equal(t.gh.merges.length, 0, 'δεύτερο merge δεν γίνεται');
    assert.deepEqual(t.gh.etiketes, ['egkrithike']);
    assert.ok(t.gh.sxolia.some(k => /^Εγκρίθηκε από Γιώργο Παγώνη μέσω Telegram/.test(k)));
    assert.match(t.minimata().at(-1), /^✅ Εγκρίθηκε και συγχωνεύτηκε το PR #7/);
    assert.equal(t.d.anamones.oles().length, 0);

    const u = stisimo({ state: 'MERGED', etiketes: [...ME, 'egkrithike'] });   // το ίχνος υπάρχει ήδη → σιωπηλό κλείσιμο
    u.d.anamones.vale({ repo: REPO, kod: '', n: 7, sha: SHA, arxi: u.d.ora, minima: 5 });
    assert.deepEqual(await elegxeAnamones(u.d), ['idi']);
    assert.equal(u.minimata().length, 0);

    const v = stisimo({ state: 'MERGED', sha: SHA2 });                         // άλλη έκδοση, χωρίς ίχνος → πράγματι «με άλλον τρόπο»
    v.d.anamones.vale({ repo: REPO, kod: '', n: 7, sha: SHA, arxi: v.d.ora, minima: 5, merge: v.d.ora });
    assert.deepEqual(await elegxeAnamones(v.d), ['idi']);
    assert.match(v.minimata().at(-1), /συγχωνεύτηκε με άλλον τρόπο/);
  });

  test('(4) το αρχείο δεν γράφεται σε άλλη κατάληξη (PR κλειστό) → ΕΝΑ μήνυμα, όχι ένα σε κάθε γύρο', async () => {
    const t = stisimo();
    t.d.anamones = mnimiPouSpaei();
    await t.pata('e');
    t.pr.state = 'CLOSED';
    t.d.anamones.spaei = true;
    assert.deepEqual(await elegxeAnamones(t.d), ['kleisto']);
    const plithos = t.minimata().length;
    assert.deepEqual(await elegxeAnamones(t.d), ['akyromeni']);
    assert.equal(t.minimata().length, plithos);
  });

  test('(5) η καταγραφή της αναμονής αποτυγχάνει στο πάτημα → ΠΑΝΤΑ μήνυμα στον Γιώργο, κανένα merge', async () => {
    const t = stisimo();
    t.d.anamones = mnimiPouSpaei();
    t.d.anamones.spaei = true;
    assert.deepEqual(await t.pata('e'), ['sfalma']);
    assert.match(t.minimata().at(-1), /^⚠️ PR #7: η έγκρισή σου ΔΕΝ καταγράφηκε \(σφάλμα στο αρχείο μνήμης: EPERM: rename\)\. Δεν έγινε merge και δεν θα γίνει μόνο του\. Λείπει: ο έλεγχος του Claude\. Πάτα ξανά/);
    assert.equal(t.gh.sxolia.length, 0, 'κανένα ίχνος «σε αναμονή» για έγκριση που δεν καταγράφηκε');
    t.pr.etiketes = ME;
    assert.deepEqual(await elegxeAnamones(t.d), []);
    assert.equal(t.gh.merges.length, 0);
  });

  test('(6) ΚΑΘΕ κλήση του gh έχει όριο χρόνου· λήξη = προσωρινό σφάλμα (ξαναδοκιμάζεται, δεν κρεμά τον βρόχο)', () => {
    const kliseis = [];
    const pseftiko = (entoli, args, o) => {
      kliseis.push({ args, o });
      const view = args[0] === 'pr' && args[1] === 'view';
      return { status: 0, stderr: '', stdout: view ? JSON.stringify({ state: 'OPEN', headRefOid: SHA, headRefName: 'kanonas/k-1', title: 't', url: 'u',
        labels: [], statusCheckRollup: [], changedFiles: 1, comments: [] }) : '{"filename":"mitroo/K.md"}\n' };
    };
    const gh = ghCli(REPO, pseftiko);
    assert.deepEqual(gh.pr(7).diadromes, ['mitroo/K.md']);           // gh pr view + gh api …/files
    gh.merge(7, SHA); gh.mergeRest(7, SHA); gh.sxolio(7, 'x'); gh.exeiSxolio(7, 'x'); gh.etiketa(7, 'a', 'b');
    assert.equal(kliseis.length, 7);
    for (const k of kliseis) assert.ok(Number.isFinite(k.o.timeout) && k.o.timeout > 0, `χωρίς όριο χρόνου: gh ${k.args.slice(0, 3).join(' ')}`);
    assert.equal(kliseis[0].o.timeout, ORIO_GH_MS);

    const kremasmeno = ghCli(REPO, () => ({ status: null, stdout: '', stderr: '', error: new Error('spawnSync gh ETIMEDOUT') }));
    for (const f of [() => kremasmeno.pr(7), () => kremasmeno.merge(7, SHA), () => kremasmeno.mergeRest(7, SHA)]) {
      assert.throws(f, e => prosorinoSfalma(e.message), 'η λήξη χρόνου πρέπει να μετρά ως προσωρινό σφάλμα');
    }
  });

  test('(8) «success» που ακόμη τρέχει και δεν έχει ώρα τέλους = τρέχει· αποτυχία χωρίς ώρα τέλους = κόκκινο (ασφαλής πλευρά)', () => {
    assert.equal(synopsiElegxon([{ name: 'syntaxi', status: 'IN_PROGRESS', conclusion: 'SUCCESS' }]).katastasi, 'trexei');
    assert.equal(synopsiElegxon([{ name: 'syntaxi', status: 'IN_PROGRESS', conclusion: 'SUCCESS', completedAt: '0001-01-01T00:00:00Z' }]).katastasi, 'trexei');
    assert.equal(synopsiElegxon([{ name: 'syntaxi', status: 'IN_PROGRESS', conclusion: 'SUCCESS', completedAt: '2026-12-17T15:50:00Z' }]).katastasi, 'prasino');
    assert.equal(synopsiElegxon([{ name: 'syntaxi', status: 'COMPLETED', conclusion: 'SUCCESS' }]).katastasi, 'prasino');
    assert.equal(synopsiElegxon([{ name: 'syntaxi', status: 'IN_PROGRESS', conclusion: 'CANCELLED' }]).katastasi, 'kokkino');
  });

  test('(9) εντολή «kokkinoi» που μπαγιάτεψε (οι έλεγχοι ξανάτρεξαν πράσινοι στο ίδιο sha) δεν δίνεται πια στη λωρίδα', () => {
    const pr = { state: 'open', head: { sha: SHA }, labels: [{ name: ELEGXTHIKE }] };
    const sx = (body, created_at) => ({ body, created_at, html_url: `https://x/${created_at}`, author_association: 'OWNER' });
    const sxolia = [sx(`<!-- elegxos-claude apofasi=dekto sha=${SHA} -->\nοκ`, '1'), sx(`${simansiEntolis('kokkinoi', SHA)}\nx`, '2')];
    const prasina = [{ name: 'dokimes', status: 'completed', conclusion: 'success' }];
    const kokkina = [{ name: 'dokimes', status: 'completed', conclusion: 'failure' }];
    assert.equal(apofasi(pr, sxolia).eidos, 'ENTOLI', 'χωρίς ελέγχους στο χέρι: η εντολή ισχύει (όπως πριν)');
    assert.equal(apofasi(pr, sxolia, kokkina).eidos, 'ENTOLI');
    assert.equal(apofasi(pr, sxolia, prasina).eidos, 'DEKTO');
    assert.equal(apofasi(pr, [sx(`${simansiEntolis('merge', SHA)}\nx`, '2')], prasina).eidos, 'ENTOLI', 'η εντολή «merge» δεν κρίνεται από τους ελέγχους');
  });

  test('(2ος έλεγχος) «Απορρίπτω» σε παλιό μήνυμα + αρχείο που δεν γράφεται + ΕΠΑΝΕΚΚΙΝΗΣΗ του bot → ΚΑΝΕΝΑ merge (μόνιμη σήμανση στο PR)', async () => {
    const t = stisimo();
    t.d.anamones = mnimiPouSpaei();
    await t.pata('e');
    t.d.anamones.spaei = true;
    assert.deepEqual(await t.pata('a', SHA2), ['nea-ekdosi']);
    assert.match(t.minimata().at(-1), /🗑 Η έγκρισή σου σε αναμονή \(έκδοση aaaaaaa\) ακυρώθηκε \(το αρχείο μνήμης δεν γράφτηκε· η ακύρωση γράφεται στο PR\)/);
    assert.ok(t.gh.sxolia.some(k => k.startsWith(simansiAkyrosis(1_000_000))));
    assert.equal(t.d.anamones.oles().length, 1, 'το αρχείο κρατά ακόμη την έγκριση');
    // «επανεκκίνηση»: καμία μνήμη της διεργασίας, μόνο το αρχείο (που ξαναγράφεται πια) και το PR
    t.d.apofasismena = new Set(); delete t.d.akyromena; t.d.anamones.spaei = false;
    t.pr.etiketes = ME;
    assert.deepEqual(await elegxeAnamones(t.d), ['akyromeni']);
    assert.equal(t.gh.merges.length, 0);
    assert.equal(t.d.anamones.oles().length, 0, 'η αναμονή σβήνει στον πρώτο γύρο της νέας διεργασίας');
  });

  test('(2ος έλεγχος) η σήμανση ακύρωσης αφορά ΜΟΝΟ εκείνο το πάτημα· νέο «Εγκρίνω» (άλλη ώρα) γίνεται merge κανονικά', async () => {
    const t = stisimo({ etiketes: ME });
    t.gh.sxolia.push(`${simansiAkyrosis(t.d.ora - 60_000)}\nπαλιά ακύρωση`);
    t.d.anamones.vale({ repo: REPO, kod: '', n: 7, sha: SHA, arxi: t.d.ora, minima: 5 });
    assert.deepEqual(await elegxeAnamones(t.d), ['egkrithike']);
    assert.equal(t.gh.merges.length, 1);
    assert.deepEqual(akyromenesAnamones([{ body: simansiAkyrosis(5), author_association: 'NONE' }]), [], 'μόνο σχόλια μελών');
  });

  test('(2ος έλεγχος) η ακύρωση δεν γράφεται ούτε στο αρχείο ούτε στο PR → το μήνυμα το λέει ρητά (όχι «κλειδώθηκε»)', async () => {
    const t = stisimo();
    t.d.anamones = mnimiPouSpaei();
    await t.pata('e');
    t.d.anamones.spaei = true;
    t.gh.sxolio = () => { throw new Error('gh pr comment: timeout'); };
    assert.deepEqual(await t.pata('a', SHA2), ['nea-ekdosi']);
    assert.match(t.minimata().at(-1), /⚠️ Η ακύρωση ΔΕΝ γράφτηκε ούτε στο αρχείο ούτε στο PR: .*Πάτα ξανά «Απορρίπτω»\./);
    assert.ok(!/κλειδώθηκε/.test(t.minimata().at(-1)));
  });

  test('(2ος έλεγχος) η υπενθύμιση των 30′ έρχεται ΜΙΑ φορά ακόμη κι αν το αρχείο δεν γράφεται', async () => {
    const t = stisimo();
    t.d.anamones = mnimiPouSpaei();
    await t.pata('e');
    t.d.anamones.spaei = true;
    t.d.ora += ORIO_ELEGXOU_MS + 1;
    assert.deepEqual(await elegxeAnamones(t.d), ['ypenthymisi']);
    const plithos = t.minimata().length;
    assert.deepEqual(await elegxeAnamones(t.d), ['anamoni']);
    assert.equal(t.minimata().length, plithos);
  });

  test('(3ος έλεγχος) «Απορρίπτω» ενώ το αρχείο ΔΕΝ ΔΙΑΒΑΖΕΤΑΙ (antivirus) → σήμανση με την ώρα στο PR· όταν ξεκλειδώσει, ΚΑΝΕΝΑ merge', async () => {
    const t = stisimo();
    t.d.anamones = mnimiPouSpaei();
    await t.pata('e');
    t.d.anamones.kleidomeno = true;
    t.d.ora += 1000;
    assert.deepEqual(await t.pata('a', SHA2), ['nea-ekdosi']);
    assert.match(t.minimata().at(-1), /⚠️ Το αρχείο αναμονών δεν διαβάζεται· για ασφάλεια ακυρώνεται με σήμανση στο PR/);
    assert.ok(t.gh.sxolia.some(k => k.startsWith(`${simansiAkyrosis(t.d.ora)}\nΚάθε έγκριση σε αναμονή μέχρι τώρα ακυρώθηκε`)));
    assert.deepEqual(await elegxeAnamones(t.d), ['sfalma'], 'κλειδωμένο αρχείο: κανένας γύρος κρίσης');
    t.d.anamones.kleidomeno = false;                                  // ξεκλειδώνει, και μάλιστα σε νέα διεργασία
    t.d.apofasismena = new Set(); delete t.d.akyromena;
    t.pr.etiketes = ME;
    assert.deepEqual(await elegxeAnamones(t.d), ['akyromeni']);
    assert.equal(t.gh.merges.length, 0);
  });

  test('(3ος έλεγχος) αρχείο που είναι φάκελος / δεν διαβάζεται → σφάλμα, ΟΧΙ «καμία αναμονή»· ανύπαρκτο αρχείο = καμία αναμονή', () => {
    const fak = mkdtempSync(join(tmpdir(), 'pyli04-'));
    try {
      assert.deepEqual(mnimiAnamononSeArxeio(join(fak, 'den-yparxei.json')).oles(), []);
      const fakelos = join(fak, 'fakelos.json');
      mkdirSync(fakelos);
      assert.throws(() => mnimiAnamononSeArxeio(fakelos).oles(), /το αρχείο αναμονών δεν διαβάζεται/);
    } finally { rmSync(fak, { recursive: true, force: true }); }
  });

  test('(3ος έλεγχος) νέο «Εγκρίνω» μετά από ακύρωση στο PR (αρχείο που δεν γράφτηκε + επανεκκίνηση) → ΝΕΑ ώρα, το merge γίνεται', async () => {
    const t = stisimo();
    t.d.anamones.vale({ repo: REPO, kod: '', n: 7, sha: SHA, arxi: t.d.ora, minima: 5 });   // παλιά, «ξαναζωντανεμένη» εγγραφή
    t.gh.sxolia.push(`${simansiAkyrosis(t.d.ora + 10)}\nακύρωση`);                          // το «Απορρίπτω» που την ακύρωσε
    t.d.ora += 20;
    assert.deepEqual(await t.pata('e'), ['anamoni-claude']);
    assert.match(t.minimata().at(-1), /Η έγκρισή σου είναι ήδη καταγεγραμμένη/);
    assert.equal(t.d.anamones.oles()[0].arxi, t.d.ora, 'το πάτημα ανανέωσε την ώρα');
    t.pr.etiketes = ME;
    assert.deepEqual(await elegxeAnamones(t.d), ['egkrithike']);
    assert.equal(t.gh.merges.length, 1);
  });

  test('(3ος έλεγχος) «Εγκρίνω» ενώ το αρχείο δεν διαβάζεται → μήνυμα «ΔΕΝ καταγράφηκε», όχι σιωπή', async () => {
    const t = stisimo();
    t.d.anamones = mnimiPouSpaei();
    t.d.anamones.kleidomeno = true;
    assert.deepEqual(await t.pata('e'), ['sfalma']);
    assert.match(t.minimata().at(-1), /^⚠️ PR #7: η έγκρισή σου ΔΕΝ καταγράφηκε/);
  });
});
