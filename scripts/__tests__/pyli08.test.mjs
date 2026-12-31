// Δοκιμές της ΠΥΛΗ-08 (εισιτήριο 918): κάθε PR ελέγχεται πάνω στο τρέχον main πριν μπει.
// Ψεύτικο Telegram και ψεύτικο GitHub με μικρό ιστορικό commit: καμία κλήση έξω.
//   node --test scripts/__tests__/pyli08.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { akyromenesAnamones, apofasi, shaTeleytaiasSimansis, teleytaiaSimansi } from '../anamoni_apofasis.mjs';
import { ORIO_LIXIS_MS, mnimiAnamononStiMnimi } from '../egkriseis_anamoni.mjs';
import { REPO, koumpi, simansiAkyrosis } from '../egkriseis_koina.mjs';
import { elegxeAnamones, ghCli, gyros } from '../egkriseis_telegram.mjs';
import { ORIO_SYNOPSIS, metriseisSeArxeio } from '../metriseis_egkriseon.mjs';
import { ORIO_GYRON, ORIO_SEIRAS_MS, ghTrexon, katharoMerge, trexonApoRythmiseis } from '../trexon_main.mjs';

const GIORGOS = '111111';
const s40 = x => String(x).repeat(40).slice(0, 40);
const PALIO = s40('a'), NEO = s40('b'), MAIN = s40('c'), XENO = s40('d'), ALLO = s40('e');
const DEKTO = 'elegxthike-claude';
const ok = name => ({ name, status: 'COMPLETED', conclusion: 'SUCCESS' });
const PRASINOI = [ok('gitleaks'), ok('dokimes')];
const TREXOUN = [ok('gitleaks'), { name: 'dokimes', status: 'IN_PROGRESS', conclusion: null }];
const KOKKINOI = [ok('gitleaks'), { name: 'dokimes', status: 'COMPLETED', conclusion: 'FAILURE' }];
const simansi = (sha, ti = 'dekto') => `<!-- elegxos-claude apofasi=${ti} sha=${sha} -->\nέλεγχος`;

/** PR αριθμών ns, όλα έτοιμα (ΔΕΚΤΟ, πράσινα) και πίσω από το main κατά ένα commit. */
function stisimo({ ns = [7], piso = 1 } = {}) {
  const prs = new Map(ns.map(n => [n, {
    state: 'OPEN', sha: PALIO, klados: `ergasia-${n}`, titlos: 'Δοκιμή', url: `https://github.com/x/y/pull/${n}`,
    etiketes: ['anamoni-egkrisis', DEKTO], elegxoi: PRASINOI, diadromes: ['scripts/x.mjs'], piso, sxolia: [simansi(PALIO)],
  }]));
  const t = { prs, merges: [], enimeroseis: [], log: [], sfalmaEnimerosis: null };
  t.goneis = { [NEO]: [PALIO, MAIN] };
  t.sto_main = new Set([MAIN]);
  t.diafores = {};
  const P = n => prs.get(Number(n));
  const gh = {
    pr: n => ({ ...P(n), etiketes: [...P(n).etiketes] }),
    merge: (n, sha) => { assert.equal(sha, P(n).sha, 'merge μόνο στο τρέχον head'); t.merges.push(n); P(n).state = 'MERGED'; },
    sxolio: (n, k) => { P(n).sxolia.push(k); },
    exeiSxolio: (n, k) => P(n).sxolia.includes(k),
    etiketa: (n, vale, vgale) => { P(n).etiketes = [...P(n).etiketes.filter(e => e !== vgale), vale]; },
    prosthese: (n, e) => { if (!P(n).etiketes.includes(e)) P(n).etiketes.push(e); },
    // όπως το ghDiavase: με τον πραγματικό κώδικα που διαβάζει τις σημάνσεις
    apofasiClaude: n => {
      const sx = P(n).sxolia.map((body, i) => ({ body, author_association: 'OWNER', created_at: `2026-01-01T00:00:${String(i).padStart(2, '0')}Z` }));
      return { ...apofasi({ head: { sha: P(n).sha }, state: 'open', labels: P(n).etiketes }, sx), akyromenes: akyromenesAnamones(sx), simansi: teleytaiaSimansi(sx), simansiSha: shaTeleytaiasSimansis(sx) };
    },
    trexon: {
      vasi: () => 'main',
      piso: (_, sha) => { const p = [...prs.values()].find(x => x.sha === sha && x.piso) ; return p ? p.piso : 0; },
      mesaSti: (_, sha) => t.sto_main.has(sha),
      goneis: sha => t.goneis[sha] || [],
      diafora: (_, eos) => t.diafores[eos] ?? 'diff --git a/x b/x\n+ένα\n',
      enimerose: (n, sha) => { t.enimeroseis.push({ n, sha }); if (t.sfalmaEnimerosis) throw new Error(t.sfalmaEnimerosis); },
    },
  };
  t.gh = gh;
  /** Το GitHub έφτιαξε το νέο commit· η πύλη έβγαλε την ετικέτα, όπως σε κάθε νέο commit. */
  t.neoCommit = (n = 7, elegxoi = PRASINOI) => Object.assign(P(n), { sha: NEO, piso: 0, elegxoi, etiketes: ['anamoni-egkrisis'] });
  const kliseis = [], oura = [];
  t.d = {
    chatId: GIORGOS, apofasismena: new Set(), anamones: mnimiAnamononStiMnimi(), ora: 1_000_000,
    gh: () => gh, log: m => t.log.push(m), perimene: async () => {},
    tg: async (m, soma) => { kliseis.push({ m, soma }); return m === 'getUpdates' ? oura.splice(0) : true; },
  };
  t.d.tora = () => t.d.ora;
  let uid = 1;
  t.pata = async (n = 7, praxi = 'e', sha = PALIO) => {
    oura.push({ update_id: uid++, callback_query: { id: `q${uid}`, from: { id: Number(GIORGOS) }, data: koumpi(praxi, n, sha, ''),
      message: { message_id: n, chat: { id: Number(GIORGOS) } } } });
    return (await gyros(t.d, 0, 0)).apotelesmata[0];
  };
  t.gyros = () => elegxeAnamones(t.d);
  t.minimata = () => kliseis.filter(k => k.m === 'sendMessage').map(k => k.soma.text);
  t.anamoni = (n = 7) => t.d.anamones.oles().find(e => e.n === n);
  return t;
}

describe('ΠΥΛΗ-08: ένα «Εγκρίνω», έλεγχος με το τρέχον main, μετά merge', () => {
  test('κλάδος στο τρέχον main ⇒ άμεσο merge, όπως πριν', async () => {
    const t = stisimo({ piso: 0 });
    assert.equal(await t.pata(), 'egkrithike');
    assert.deepEqual([t.merges, t.enimeroseis], [[7], []]);
  });

  test('πίσω ⇒ ενημέρωση, νέοι έλεγχοι, μεταφορά του ΔΕΚΤΟ, ένα merge με ένα πάτημα', async () => {
    const t = stisimo();
    assert.equal(await t.pata(), 'trexon-main');
    assert.match(t.minimata().at(-1), /ελέγχεται με το τρέχον main/);
    assert.deepEqual(t.merges, []);
    const arxi = t.anamoni().arxi;

    t.d.ora += 60_000;
    assert.deepEqual(await t.gyros(), ['trexon-main']);
    assert.deepEqual(t.enimeroseis, [{ n: 7, sha: PALIO }]);

    t.neoCommit(7, TREXOUN);
    assert.deepEqual(await t.gyros(), ['metafora']);
    assert.equal(t.anamoni().sha, NEO);
    assert.equal(t.anamoni().arxi, arxi, 'οι 24 ώρες μετρούν από το πάτημα');
    assert.ok(t.prs.get(7).etiketes.includes(DEKTO));
    assert.equal(t.gh.apofasiClaude(7).eidos, 'DEKTO', 'η λωρίδα και η πύλη διαβάζουν ΔΕΚΤΟ για το νέο sha');
    await t.gyros();
    assert.deepEqual(t.merges, [], 'όσο τρέχουν οι έλεγχοι: τίποτα');

    t.prs.get(7).elegxoi = PRASINOI;
    assert.deepEqual(await t.gyros(), ['egkrithike']);
    assert.deepEqual(t.merges, [7]);
    assert.equal(t.minimata().filter(m => /τρέχον main/.test(m)).length, 1, 'ένα μόνο μήνυμα αναμονής');
  });

  test('έλεγχος που δεν φάνηκε ακόμη στη νέα έκδοση ⇒ το «πράσινο» δεν μετρά', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros();
    t.neoCommit(7, [ok('gitleaks')]);
    await t.gyros();
    assert.deepEqual(await t.gyros(), ['anamoni']);
    assert.deepEqual(t.merges, []);
    t.prs.get(7).elegxoi = PRASINOI;
    await t.gyros();
    assert.deepEqual(t.merges, [7]);
  });

  test('έλεγχος που αφαιρέθηκε στο main ⇒ ένα μήνυμα με το όνομά του μετά το όριο, κανένα merge', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros();
    t.neoCommit(7, [ok('gitleaks')]);
    await t.gyros();
    const prin = t.minimata().length;
    assert.deepEqual(await t.gyros(), ['anamoni']);
    assert.equal(t.minimata().length, prin, 'πριν από το όριο: σιωπή');
    t.d.ora += ORIO_SEIRAS_MS;
    assert.deepEqual(await t.gyros(), ['anamoni']);
    assert.deepEqual(await t.gyros(), ['anamoni']);
    assert.equal(t.minimata().length, prin + 1);
    assert.match(t.minimata().at(-1), /δεν φάνηκε ο έλεγχος dokimes/);
    assert.deepEqual(t.merges, []);
  });

  test('ΔΕΚΤΟ γραμμένο για άλλη έκδοση ή χωρίς sha ⇒ καμία μεταφορά', async () => {
    for (const sxolio of [simansi(ALLO), '<!-- elegxos-claude apofasi=dekto -->']) {
      const t = stisimo();
      await t.pata(); await t.gyros();
      t.neoCommit();
      t.prs.get(7).sxolia.push(sxolio);
      assert.deepEqual(await t.gyros(), ['nea-ekdosi']);
      assert.match(t.minimata().at(-1), /ΔΕΚΤΟ γράφτηκε για άλλη έκδοση/);
      assert.deepEqual([t.merges, t.prs.get(7).etiketes.includes(DEKTO)], [[], false]);
    }
  });

  test('το σχόλιο της μεταφοράς γράφτηκε και το bot έπεσε ⇒ η μεταφορά ολοκληρώνεται', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros();
    t.neoCommit();
    t.prs.get(7).sxolia.push(simansi(NEO));
    assert.deepEqual(await t.gyros(), ['metafora']);
    assert.deepEqual(await t.gyros(), ['egkrithike']);
  });

  test('η πύλη έβγαλε την ετικέτα μετά τη μεταφορά ⇒ ξαναμπαίνει', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros(); t.neoCommit(); await t.gyros();
    t.prs.get(7).etiketes = ['anamoni-egkrisis'];
    assert.deepEqual(await t.gyros(), ['anamoni']);
    assert.deepEqual(await t.gyros(), ['egkrithike']);
  });

  test('κόκκινοι με το τρέχον main ⇒ κανένα merge, μήνυμα με την αιτία', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros(); t.neoCommit(7, KOKKINOI); await t.gyros(); await t.gyros();
    assert.deepEqual(t.merges, []);
    assert.equal(t.anamoni(), undefined);
    assert.match(t.minimata().at(-1), /δεν πέρασαν με το τρέχον main .*dokimes/s);
  });

  test('το main προχώρησε ξανά πριν το merge ⇒ δεύτερη ενημέρωση, όχι merge', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros(); t.neoCommit(); await t.gyros();
    t.prs.get(7).piso = 1;
    assert.deepEqual(await t.gyros(), ['trexon-main']);
    assert.deepEqual(t.enimeroseis.at(-1), { n: 7, sha: NEO });
    assert.deepEqual(t.merges, []);
  });
});

describe('ΠΥΛΗ-08: το ΔΕΚΤΟ περνά μόνο σε καθαρό merge με ίδια διαφορά', () => {
  for (const [onoma, allagi] of [
    ['άλλη διαφορά', t => { t.diafores[NEO] = 'diff --git a/x b/x\n+δύο\n'; }],
    ['κανονικό commit, όχι merge', t => { t.goneis[NEO] = [PALIO]; }],
    ['merge πάνω σε άλλο commit', t => { t.goneis[NEO] = [ALLO, MAIN]; }],
    ['merge άλλου κλάδου, όχι του main', t => { t.goneis[NEO] = [PALIO, XENO]; }],
    ['η διαφορά δεν διαβάζεται', t => { t.gh.trexon.diafora = () => { throw new Error('HTTP 406: diff too large'); }; }],
    ['«αλλαγές» του Claude στο μεταξύ', t => { t.prs.get(7).sxolia.push(simansi(PALIO, 'allages')); }],
  ]) {
    test(`${onoma} ⇒ η έγκριση ακυρώνεται, κανένα ΔΕΚΤΟ, κανένα merge`, async () => {
      const t = stisimo();
      await t.pata(); await t.gyros(); t.neoCommit(); allagi(t);
      await t.gyros(); await t.gyros();
      assert.deepEqual(t.merges, []);
      assert.equal(t.anamoni(), undefined);
      assert.ok(!t.prs.get(7).etiketes.includes(DEKTO));
      assert.ok(!t.prs.get(7).sxolia.some(s => s.startsWith(`<!-- elegxos-claude apofasi=dekto sha=${NEO}`)));
    });
  }

  test('προσωρινό σφάλμα ανάγνωσης ⇒ ούτε μεταφορά ούτε ακύρωση, ξαναδοκιμάζει', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros(); t.neoCommit();
    const kali = t.gh.trexon.diafora;
    t.gh.trexon.diafora = () => { throw new Error('HTTP 502'); };
    await t.gyros();
    assert.equal(t.anamoni().sha, PALIO);
    t.gh.trexon.diafora = kali;
    assert.deepEqual(await t.gyros(), ['metafora']);
  });

  test('νέο commit χωρίς ενημέρωση από το bot ⇒ ακύρωση, ακόμη κι αν μοιάζει καθαρό', async () => {
    const t = stisimo();
    await t.pata(); t.neoCommit(); await t.gyros();
    assert.equal(t.anamoni(), undefined);
    assert.deepEqual(t.merges, []);
  });

  test('«αλλαγές» μετά τη μεταφορά, γραμμένες για την παλιά έκδοση ⇒ κανένα merge', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros(); t.neoCommit(); await t.gyros();
    t.prs.get(7).sxolia.push(simansi(PALIO, 'allages'));
    await t.gyros();
    assert.deepEqual(t.merges, []);
    assert.equal(t.anamoni(), undefined);
  });

  test('ακύρωση γραμμένη στο PR ⇒ κανένα merge', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros(); t.neoCommit();
    t.prs.get(7).sxolia.push(simansiAkyrosis(t.d.ora + 1));
    await t.gyros(); await t.gyros();
    assert.deepEqual(t.merges, []);
  });

  test('24 ώρες από το πάτημα ⇒ λήγει και μετά τη μεταφορά', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros(); t.neoCommit(); await t.gyros();
    t.d.ora += ORIO_LIXIS_MS + 1;
    await t.gyros();
    assert.deepEqual(t.merges, []);
    assert.equal(t.anamoni(), undefined);
  });
});

describe('ΠΥΛΗ-08: ενημέρωση που δεν γίνεται, σειρά, ένα PR τη φορά', () => {
  test('συγκρούσεις ⇒ μήνυμα με αιτία, εντολή στη λωρίδα, καμία αναμονή', async () => {
    const t = stisimo();
    await t.pata();
    t.sfalmaEnimerosis = 'gh api: merge conflict between base and head (HTTP 422)';
    assert.deepEqual(await t.gyros(), ['sfalma']);
    assert.match(t.minimata().at(-1), /merge conflict/);
    assert.equal(t.gh.apofasiClaude(7).eidos, 'ENTOLI');
    assert.equal(t.anamoni(), undefined);
  });

  test('προσωρινό σφάλμα ⇒ ξαναδοκιμάζει· άρνηση επειδή το head άλλαξε ήδη ⇒ δεν είναι σφάλμα', async () => {
    const t = stisimo();
    await t.pata();
    t.sfalmaEnimerosis = 'gh api: HTTP 502';
    await t.gyros();
    assert.ok(t.anamoni());
    t.gh.trexon.enimerose = () => { t.neoCommit(); throw new Error('expected head sha didn’t match current head ref (HTTP 422)'); };
    assert.deepEqual(await t.gyros(), ['trexon-main']);
    assert.deepEqual(await t.gyros(), ['metafora']);
  });

  test('άγνωστο αν είναι πίσω ⇒ κανένα merge', async () => {
    const t = stisimo({ piso: 0 });
    t.gh.trexon.piso = () => { throw new Error('HTTP 500'); };
    assert.equal(await t.pata(), 'trexon-main');
    await t.gyros();
    assert.deepEqual(t.merges, []);
    assert.ok(t.anamoni());
  });

  test('δύο εγκρίσεις ⇒ με σειρά· το δεύτερο ξεκινά αφού μπει το πρώτο', async () => {
    const t = stisimo({ ns: [7, 8] });
    await t.pata(8); t.d.ora += 1000; await t.pata(7);
    await t.gyros();
    assert.deepEqual(t.enimeroseis.map(x => x.n), [8]);
    await t.gyros();
    assert.ok(!t.enimeroseis.some(x => x.n === 7));
    t.neoCommit(8); await t.gyros(); await t.gyros();
    assert.deepEqual(t.merges, [8]);
    await t.gyros();
    assert.equal(t.enimeroseis.at(-1).n, 7);
  });

  test('κλάδος που έχει ήδη όλο το main ⇒ άμεσο merge, κι ας ελέγχεται άλλο PR', async () => {
    const t = stisimo({ ns: [7, 8] });
    Object.assign(t.prs.get(8), { sha: ALLO, piso: 0, sxolia: [simansi(ALLO)] });
    await t.pata(7); await t.gyros();
    assert.equal(await t.pata(8, 'e', ALLO), 'egkrithike');
    assert.deepEqual(t.merges, [8]);
  });

  test('PR με κολλημένους ελέγχους κρατά τη σειρά ως το όριο, όχι για πάντα', async () => {
    const t = stisimo({ ns: [7, 8] });
    t.prs.get(8).sha = ALLO; t.prs.get(8).sxolia = [simansi(ALLO)];
    await t.pata(7); await t.gyros();
    assert.equal(await t.pata(8, 'e', ALLO), 'trexon-main');
    assert.match(t.minimata().at(-1), /Στη σειρά, μετά το .*7/);
    t.neoCommit(7, TREXOUN); await t.gyros();
    assert.deepEqual(t.enimeroseis.map(x => x.n), [7]);
    t.d.ora += ORIO_SEIRAS_MS + 1;
    await t.gyros();
    assert.deepEqual(t.enimeroseis.map(x => x.n), [7, 8]);
  });

  test('ενημέρωση που αποτυγχάνει συνέχεια δεν ανανεώνει το όριο της σειράς', async () => {
    const t = stisimo({ ns: [7, 8] });
    t.sfalmaEnimerosis = 'HTTP 502';
    await t.pata(7); t.d.ora += 1000; await t.pata(8);
    for (let i = 0; i < 4; i++) { await t.gyros(); t.d.ora += ORIO_SEIRAS_MS / 3; }
    await t.gyros();
    assert.ok(t.enimeroseis.some(x => x.n === 8));
    assert.equal(t.anamoni(7).enimerosi.gyroi, 1, 'επανάληψη δεν είναι νέος γύρος');
  });

  for (const [onoma, allagi] of [
    ['κόκκινοι έλεγχοι', t => t.neoCommit(7, KOKKINOI)],
    ['συγκρούσεις', t => { t.sfalmaEnimerosis = 'merge conflict between base and head (HTTP 422)'; }],
  ]) {
    test(`PR που κόπηκε (${onoma}) δεν κρατά το επόμενο`, async () => {
      const t = stisimo({ ns: [7, 8] });
      if (onoma === 'συγκρούσεις') allagi(t);
      await t.pata(7); t.d.ora += 1000; await t.pata(8);
      await t.gyros();
      if (onoma !== 'συγκρούσεις') { allagi(t); await t.gyros(); await t.gyros(); }
      t.sfalmaEnimerosis = null; await t.gyros();
      assert.equal(t.anamoni(7), undefined);
      assert.equal(t.enimeroseis.at(-1).n, 8);
    });
  }

  test('το main προχωρά συνέχεια ⇒ σταματά μετά από λίγους γύρους, με μήνυμα', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros();
    for (let i = 1; i <= ORIO_GYRON; i++) {
      const palio = t.prs.get(7).sha, neo = s40(i);
      t.goneis[neo] = [palio, MAIN];
      Object.assign(t.prs.get(7), { sha: neo, piso: 1, etiketes: ['anamoni-egkrisis'] });
      await t.gyros(); await t.gyros();
    }
    assert.equal(t.enimeroseis.length, ORIO_GYRON);
    assert.deepEqual(t.merges, []);
    assert.equal(t.anamoni(), undefined);
    assert.match(t.minimata().at(-1), /το main προχώρησε πάλι/);
  });

  test('«Απορρίπτω» από το αρχικό μήνυμα όσο ελέγχεται ⇒ κανένα merge', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros(); t.neoCommit(); await t.gyros();
    await t.pata(7, 'a');
    await t.gyros();
    assert.deepEqual(t.merges, []);
    assert.equal(t.anamoni(), undefined);
  });
});

describe('ΠΥΛΗ-08: αλυσίδα ενημερώσεων', () => {
  const N2 = s40('2'), N3 = s40('3');
  const alysida = async allagi => {
    const t = stisimo();
    await t.pata(); await t.gyros();
    Object.assign(t.goneis, { [N2]: [NEO, MAIN], [N3]: [N2, MAIN] });
    t.neoCommit(); t.prs.get(7).sha = N3;
    allagi?.(t);
    await t.gyros(); await t.gyros();
    return t;
  };

  test('τρεις καθαροί κρίκοι ⇒ μεταφορά και merge', async () => {
    const t = await alysida();
    assert.deepEqual(t.merges, [7]);
    assert.ok(t.prs.get(7).sxolia.some(s => s.startsWith(simansi(N3).split('\n')[0])));
  });

  for (const [onoma, allagi] of [
    ['κανονικό commit στη μέση', t => { t.goneis[N2] = [NEO]; }],
    ['αλλαγή με το χέρι στον μεσαίο κρίκο, κι ας αναιρείται μετά', t => { t.diafores[N2] = 'diff --git a/x b/x\n+χέρι\n'; }],
    ['merge άλλου κλάδου στον πρώτο', t => { t.goneis[NEO] = [PALIO, XENO]; }],
    ['η αλυσίδα δεν φτάνει στην εγκεκριμένη έκδοση', t => { t.goneis[NEO] = [ALLO, MAIN]; }],
  ]) {
    test(`${onoma} ⇒ καμία μεταφορά, κανένα merge`, async () => {
      const t = await alysida(allagi);
      assert.deepEqual(t.merges, []);
      assert.equal(t.anamoni(), undefined);
      assert.ok(!t.prs.get(7).etiketes.includes(DEKTO));
    });
  }
});

describe('ΠΥΛΗ-08: διακόπτης, επανεκκίνηση, μέτρηση', () => {
  test('ο διακόπτης κλείνει μόνο με ρητό false', () => {
    assert.equal(trexonApoRythmiseis({ elegxos_trexon_main: false }), false);
    for (const r of [{}, null, { elegxos_trexon_main: true }, { elegxos_trexon_main: 'false' }]) assert.equal(trexonApoRythmiseis(r), true);
  });

  test('κλειστός διακόπτης ⇒ άμεσο merge όπως πριν· δεν διαβάζεται ⇒ ο έλεγχος μένει', async () => {
    const t = stisimo();
    t.d.elegxosTrexon = () => { throw new Error('χαλασμένο αρχείο'); };
    assert.equal(await t.pata(), 'trexon-main');
    t.d.elegxosTrexon = () => false;
    await t.gyros();
    assert.deepEqual([t.merges, t.enimeroseis], [[7], []]);
  });

  test('διακόπτης που κλείνει στη μέση δεν χάνει όσα ενημερώθηκαν ήδη', async () => {
    const t = stisimo();
    await t.pata(); await t.gyros(); t.neoCommit();
    t.d.elegxosTrexon = () => false;
    await t.gyros(); await t.gyros();
    assert.deepEqual(t.merges, [7]);
  });

  test('επανεκκίνηση αφού ζητήθηκε ενημέρωση χωρίς απάντηση ⇒ συνεχίζει, ένα merge', async () => {
    const t = stisimo();
    t.sfalmaEnimerosis = 'HTTP 504';
    await t.pata(); await t.gyros();
    const { anamones, chatId, gh, log, perimene, tg, tora, ora } = t.d;
    t.d = { anamones, chatId, gh, log, perimene, tg, tora, ora, apofasismena: new Set() };   // ό,τι ήταν στη μνήμη χάθηκε
    t.neoCommit();
    await t.gyros(); await t.gyros(); await t.gyros();
    assert.deepEqual(t.merges, [7]);
  });

  test('μέτρηση ανά έγκριση και μία σύνοψη στις πρώτες 20· χαλασμένη μέτρηση δεν αγγίζει το merge', async () => {
    const f = mkdtempSync(join(tmpdir(), 'metriseis-'));
    try {
      const mnimi = metriseisSeArxeio(join(f, 'm.json'));
      const minimata = [];
      for (let i = 0; i <= ORIO_SYNOPSIS; i++) {
        const t = stisimo();
        t.d.metriseis = mnimi;
        await t.pata(); await t.gyros(); t.neoCommit();
        if (i === 0) t.diafores[NEO] = 'άλλη';
        await t.gyros(); t.d.ora += 5 * 60_000; await t.gyros();
        minimata.push(...t.minimata());
      }
      const { eggrafes } = mnimi.diavase();
      assert.deepEqual([eggrafes[0].telos, eggrafes[0].xathikeDekto], ['nea-ekdosi', true]);
      assert.deepEqual([eggrafes[1].telos, eggrafes[1].gyroi, eggrafes[1].ms], ['mpike', 1, 5 * 60_000]);
      const s = minimata.filter(m => m.startsWith('📊'));
      assert.equal(s.length, 1);
      assert.match(s[0], /Μπήκαν: 19· δεν μπήκαν: 1[^]*διάμεσος 5,0′[^]*ΔΕΚΤΟ που χάθηκαν: 1/);
    } finally { rmSync(f, { recursive: true, force: true }); }
    const t = stisimo({ piso: 0 });
    t.d.metriseis = { diavase: () => { throw new Error('EBUSY'); } };
    assert.equal(await t.pata(), 'egkrithike');
  });
});

describe('ΠΥΛΗ-08: οι κλήσεις στο GitHub', () => {
  test('το πραγματικό ghCli έχει ό,τι χρειάζεται (αλλιώς η πύλη θα έκανε merge χωρίς έλεγχο)', () => {
    const args = [];
    const gh = ghCli(REPO, (_, a) => { args.push(a); return { status: 0, stdout: a.includes('--jq') ? '{"piso":3,"mprosta":0}' : 'diff' }; });
    assert.equal(typeof gh.prosthese, 'function');
    assert.equal(gh.trexon.piso('main', PALIO), 3);
    assert.equal(gh.trexon.mesaSti('main', PALIO), true);
    assert.equal(gh.trexon.diafora(MAIN, PALIO), 'diff');
    gh.trexon.enimerose(7, PALIO);
    assert.deepEqual(args.at(-1), ['api', '-X', 'PUT', `repos/${REPO}/pulls/7/update-branch`, '-f', `expected_head_sha=${PALIO}`]);
    for (const a of args) assert.ok(!a.includes('-R'), 'το gh api δεν δέχεται -R');
  });

  test('σφάλμα του gh ή άγνωστη απάντηση = σφάλμα, ποτέ «δεν είναι πίσω»', () => {
    assert.throws(() => ghTrexon(REPO, () => '{"piso":null}').piso('main', PALIO));
    assert.throws(() => ghCli(REPO, () => ({ status: 1, stderr: 'HTTP 404' }), { epanalipseis: 0 }).trexon.piso('main', PALIO));
  });

  test('διαφορά πάνω από 1 MB διαβάζεται· αν η κλήση κοπεί, το μήνυμα λέει την αιτία', () => {
    const megali = (_, __, epiloges) => spawnSync(process.execPath, ['-e', 'process.stdout.write("x".repeat(3 * 1024 * 1024))'], epiloges);
    assert.equal(ghCli(REPO, megali).trexon.diafora(MAIN, PALIO).length, 3 * 1024 * 1024);
    const komeni = () => ({ status: null, stdout: 'diff --git a/x b/x', stderr: '', error: new Error('spawnSync gh ENOBUFS') });
    assert.throws(() => ghCli(REPO, komeni, { epanalipseis: 0 }).trexon.diafora(MAIN, PALIO), /ENOBUFS/);
  });

  test('κενή διαφορά = όχι μεταφορά', () => {
    const gh = { goneis: () => [PALIO, MAIN], mesaSti: () => true, diafora: () => '' };
    assert.equal(katharoMerge(gh, { vasi: 'main', palio: PALIO, neo: NEO }).katharo, false);
  });
});
