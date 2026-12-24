// ΡΟΗ-03: καμία λωρίδα δεν στέκεται. Ψεύτικη σειρά, ψεύτικο GitHub, ψεύτικο Telegram, ψεύτικο ρολόι· καμία αληθινή κλήση.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { miaFora } from '../anamoni_apofasis.mjs';
import {
  ETIKETA_EGKRISIS, ETIKETA_LORIDAS, LEXI_DIAKOPIS, ORIO_ANAMONIS_MS, ORIO_SIOPIS_MS, ORIO_VROXOU_MS, allagi, apofasiStop, egkekrimenes, eikona,
  elegxeLorides, ergaleioAnamonis, ghLoridas, minymataLoridon, mnimiLoridon, odigies,
} from '../lorides.mjs';

const SEIRA = [
  '# ΣΕΙΡΑ', '',
  '## ΛΩΡΙΔΑ Α (bim)', '| # | Κωδικός | Τι | Προδιαγραφή | Κατάσταση |', '|---|---|---|---|---|',
  '| 6 | Χ-06 | παλιό | «Χ» | ΕΓΙΝΕ |',
  '| 7 | ΤΟΜ-02 | τομή | «ΤΟΜ» | ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ |',
  '| 8 | ΥΛ-01 | υλικά | «ΥΛ» | ΕΓΚΡΙΘΗΚΕ |',
  '',
  '## ΛΩΡΙΔΑ Β (elegxoi)', '| # | Κωδικός | Τι | Προδιαγραφή | Κατάσταση |', '|---|---|---|---|---|',
  '| 1 | Υ-01 | κάτι | «Υ» | ΕΓΙΝΕ |',
].join('\n');
const T0 = Date.parse('2026-12-18T15:00:00Z');

describe('apofasiStop (hook Stop)', () => {
  test('χωρίς παύση ⇒ block με τα βήματα και την πρώτη ανοιχτή γραμμή', () => {
    const { exodos, simeio } = apofasiStop({ L: 'Α', seira: SEIRA, tora: T0 });
    assert.equal(exodos.decision, 'block');
    assert.match(exodos.reason, /ΤΟΜ-02/);
    assert.match(exodos.reason, /lorides\.mjs pr Α/);
    assert.match(exodos.reason, /erotiseis_loridon\.mjs neo Α/);
    assert.match(exodos.reason, /lorides\.mjs anamoni Α/);
    assert.equal(simeio.katastasi, 'douleyei');
    assert.equal(simeio.mplok, true);
  });
  test('παύση του Γιώργου ⇒ σταματά, κατάσταση pausi (κανένα Telegram)', () => {
    const { exodos, simeio } = apofasiStop({ L: 'Α', seira: SEIRA, pausi: true, tora: T0 });
    assert.equal(exodos, null);
    assert.equal(simeio.katastasi, 'pausi');
  });
  test('προστασία από βρόχο: ξανά stop μέσα σε 2′ χωρίς δουλειά ⇒ σταματά ως «stamatise»', () => {
    const proig = { ora: new Date(T0 - 30_000).toISOString(), mplok: true, grammi: 'x' };
    const { exodos, simeio } = apofasiStop({ L: 'Α', seira: SEIRA, eisodos: { stop_hook_active: true }, proigoumeno: proig, tora: T0 });
    assert.equal(exodos, null);
    assert.equal(simeio.katastasi, 'stamatise');
    // μετά από 2′ (η λωρίδα δούλεψε στο μεταξύ) ⇒ ξανά block
    const arga = { ...proig, ora: new Date(T0 - ORIO_VROXOU_MS - 1).toISOString() };
    assert.equal(apofasiStop({ L: 'Α', seira: SEIRA, eisodos: { stop_hook_active: true }, proigoumeno: arga, tora: T0 }).exodos.decision, 'block');
    // χωρίς stop_hook_active (κανονικό τέλος απάντησης) ⇒ block
    assert.equal(apofasiStop({ L: 'Α', seira: SEIRA, proigoumeno: proig, tora: T0 }).exodos.decision, 'block');
  });
  test('σειρά που δεν διαβάζεται ⇒ ακόμη block (η λωρίδα έχει και άλλες πηγές δουλειάς)', () => {
    const { exodos, simeio } = apofasiStop({ L: 'Β', seira: null, tora: T0 });
    assert.equal(exodos.decision, 'block');
    assert.match(simeio.logos, /ΣΕΙΡΑ/);
  });
  test('οι οδηγίες λένε: δεν περιμένεις άπρακτη, όριο 3 PR (#702)', () => {
    const o = odigies('Β', null);
    assert.match(o, /εφικτή/);
    assert.match(o, /Ως 3 ανοιχτά PR/);
    assert.match(o, new RegExp(ETIKETA_EGKRISIS));
  });
});

describe('αναμονή με βάση σύγκρισης (lorides.mjs anamoni)', () => {
  const R = 'YorgosPag/pagonis-bim';
  test('όλες οι γραμμές ΕΓΚΡΙΘΗΚΕ της λωρίδας, όχι μόνο η πρώτη ανοιχτή', () => {
    assert.deepEqual(egkekrimenes(SEIRA, 'Α').map(g => g.split('|')[2].trim()), ['ΥΛ-01']);
    assert.deepEqual(egkekrimenes(SEIRA, 'Β'), []);
    assert.deepEqual(egkekrimenes(null, 'Α'), []);
  });
  test('καμία αλλαγή ⇒ null· ό,τι υπήρχε ήδη δεν ξαναδίνεται', () => {
    const v = eikona({ seira: SEIRA, L: 'Α', pr: [{ n: 9, grammi: 'ΑΝΑΜΟΝΗ' }], erotiseis: [{ n: 3, eidos: 'ANAMONI' }] });
    assert.equal(allagi(v, v, R), null);
  });
  test('νέα έγκριση στη σειρά ή νέο εγκεκριμένο εισιτήριο ⇒ ΝΕΑ ΔΟΥΛΕΙΑ', () => {
    const v = eikona({ seira: SEIRA, L: 'Α' });
    const t = eikona({ seira: SEIRA.replace('| ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ |', '| ΕΓΚΡΙΘΗΚΕ |'), L: 'Α' });
    assert.match(allagi(v, t, R), /^ΝΕΑ ΔΟΥΛΕΙΑ .*ΤΟΜ-02/);
    const t2 = eikona({ seira: SEIRA, L: 'Α', doulies: [{ n: 58, titlos: '[ΤΟΜ-02] Σχέδιο τομής' }] });
    assert.equal(allagi(v, t2, R), 'ΝΕΑ ΔΟΥΛΕΙΑ #58 [ΤΟΜ-02] Σχέδιο τομής');
  });
  test('προτεραιότητα: πρώτα ΑΛΛΑΓΕΣ σε PR, μετά απάντηση, μετά νέα δουλειά', () => {
    const v = eikona({ seira: SEIRA, L: 'Α', pr: [{ n: 9, grammi: 'ΑΝΑΜΟΝΗ' }], erotiseis: [{ n: 3, eidos: 'ANAMONI' }] });
    const t = eikona({
      seira: SEIRA.replace('| ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ |', '| ΕΓΚΡΙΘΗΚΕ |'), L: 'Α',
      pr: [{ n: 9, grammi: 'ΑΛΛΑΓΕΣ sha=a σχόλιο=u' }], erotiseis: [{ n: 3, eidos: 'APANTISI' }],
    });
    assert.equal(allagi(v, t, R), `PR ${R}#9 ΑΛΛΑΓΕΣ sha=a σχόλιο=u`);
    assert.equal(allagi(v, { ...t, pr: v.pr }, R), 'ΑΠΑΝΤΗΣΗ #3');
  });
  test('ΔΕΚΤΟ δεν είναι γεγονός για τη λωρίδα· PR που χάθηκε από τα ανοιχτά ⇒ έκλεισε', () => {
    const v = eikona({ seira: SEIRA, L: 'Α', pr: [{ n: 9, grammi: 'ΑΝΑΜΟΝΗ' }] });
    assert.equal(allagi(v, eikona({ seira: SEIRA, L: 'Α', pr: [{ n: 9, grammi: 'ΔΕΚΤΟ sha=a' }] }), R), null);
    assert.match(allagi(v, eikona({ seira: SEIRA, L: 'Α' }), R), /^PR .*#9 έκλεισε .*--mia/);
  });
  test('ερώτηση που έκλεισε (απαντήθηκε) ⇒ ΑΠΑΝΤΗΣΗ', () => {
    const v = eikona({ seira: SEIRA, L: 'Α', erotiseis: [{ n: 3, eidos: 'GIORGOS' }] });
    assert.equal(allagi(v, eikona({ seira: SEIRA, L: 'Α' }), R), 'ΑΠΑΝΤΗΣΗ #3');
  });
});

describe('ghLoridas', () => {
  test('πρόχειρα δεν είναι της λωρίδας· εγκεκριμένα εισιτήρια με ΚΑΙ τις δύο ετικέτες', () => {
    const kliseis = [];
    const trexe = (cmd, args, opts) => {
      kliseis.push(args);
      const p = args.at(-1);
      let out = [];
      if (p.includes('/pulls?state=open')) out = [{ number: 2, draft: true, head: { ref: 'a' } }];
      if (p.includes('/issues?state=open')) out = [{ number: 58, title: 'Τ', html_url: 'u' }, { number: 59, pull_request: {} }];
      assert.ok(opts.timeout > 0);
      return { status: 0, stdout: JSON.stringify(out) };
    };
    const gh = ghLoridas('Α', trexe);
    assert.equal(gh.repo, 'YorgosPag/pagonis-bim');
    assert.deepEqual(gh.anoixtaPR(), []);
    assert.deepEqual(gh.doulies(), [{ n: 58, titlos: 'Τ', url: 'u' }]);
    assert.ok(kliseis.at(-1).at(-1).includes(`labels=${ETIKETA_LORIDAS['Α']},${ETIKETA_EGKRISIS}`));
  });
});

describe('Telegram του bot για τις λωρίδες', () => {
  const s = (katastasi, ora, grammi = 'γ1', logos = '') => ({ lorida: 'Α', ora: new Date(ora).toISOString(), katastasi, logos, grammi });
  test('πρώτη ανάγνωση: κανένα «νέα δουλειά»· αλλαγή γραμμής ⇒ ένα μήνυμα', () => {
    const e = new Map();
    assert.deepEqual(minymataLoridon([{ L: 'Α', s: s('douleyei', T0) }], e, T0), []);
    const m = minymataLoridon([{ L: 'Α', s: s('douleyei', T0, 'γ2') }], e, T0);
    assert.equal(m.length, 1);
    assert.match(m[0], /νέα δουλειά\nγ2/);
    assert.deepEqual(minymataLoridon([{ L: 'Α', s: s('douleyei', T0, 'γ2') }], e, T0), []);
  });
  test('«σταμάτησε» ⇒ ένα μήνυμα ανά γεγονός· 30′ σιωπή ⇒ ένα μήνυμα· παύση ⇒ τίποτα', () => {
    const e = new Map();
    assert.match(minymataLoridon([{ L: 'Α', s: s('stamatise', T0, 'γ1', 'όριο') }], e, T0)[0], /⛔.*όριο/);
    assert.deepEqual(minymataLoridon([{ L: 'Α', s: s('stamatise', T0, 'γ1', 'όριο') }], e, T0 + 600_000), []);
    const e2 = new Map();
    assert.match(minymataLoridon([{ L: 'Β', s: s('anamoni', T0) }], e2, T0 + ORIO_SIOPIS_MS + 1)[0], /⚠️ Λωρίδα Β/);
    assert.deepEqual(minymataLoridon([{ L: 'Β', s: s('anamoni', T0) }], e2, T0 + ORIO_SIOPIS_MS + 60_000), []);
    assert.deepEqual(minymataLoridon([{ L: 'Β', s: s('pausi', T0) }], new Map(), T0 + 10 * ORIO_SIOPIS_MS), []);
  });
  test('Telegram που αποτυγχάνει ⇒ το γεγονός ξαναδοκιμάζεται στον επόμενο γύρο', async () => {
    const eidomena = new Map();
    const mnimi = { oles: () => [{ L: 'Α', s: s('stamatise', T0, 'γ', 'σφάλμα') }] };
    let fores = 0;
    const steile = async () => { if (!fores++) throw new Error('δίκτυο'); };
    const d = { mnimi, eidomena, steile, log: () => {}, tora: () => T0 };
    assert.deepEqual(await elegxeLorides(d), ['sfalma']);
    assert.deepEqual(await elegxeLorides(d), ['stalthike']);
    assert.deepEqual(await elegxeLorides(d), []);
  });
});

describe('mnimiLoridon', () => {
  test('σημεία ζωής και παύση σε φάκελο, με λατινικά ονόματα αρχείων', () => {
    const f = mkdtempSync(join(tmpdir(), 'lorides-'));
    const m = mnimiLoridon(f);
    m.grapse('Α', { ora: 'x', katastasi: 'douleyei' });
    assert.equal(m.diavase('Α').katastasi, 'douleyei');
    assert.equal(m.diavase('Β'), null);
    assert.equal(m.pausi('Α'), false);
    m.valePausi('Α', true);
    assert.equal(m.pausi('Α'), true);
    m.valePausi('Α', false);
    assert.equal(m.pausi('Α'), false);
    assert.deepEqual(m.oles().map(x => x.L), ['Α']);
  });
});

describe('δεσμευτικά του ελέγχου Claude (#55)', () => {
  test('λέξεις διακοπής στην αρχή του μηνύματος· όχι μέσα σε άλλη λέξη ή πρόταση', () => {
    for (const m of ['σταμάτα', 'Σταματα τώρα', '  στοπ', 'STOP', 'παύση', 'Παυση!', '«σταμάτα»']) assert.ok(LEXI_DIAKOPIS.test(m), m);
    for (const m of ['συνέχισε', 'μη σταματάς', 'stopwatch', 'σταματάει η λωρίδα;', 'Παυσανίας']) assert.ok(!LEXI_DIAKOPIS.test(m), m);
  });
  test('hook UserPromptSubmit: «σταμάτα» ⇒ .pausi ⇒ το Stop αφήνει τη λωρίδα να σταματήσει· «συνέχισε» ⇒ σβήνει', () => {
    const f = mkdtempSync(join(tmpdir(), 'lorides-'));
    const script = join(import.meta.dirname, '..', 'lorides.mjs');
    const trexe = (entoli, eisodos) => spawnSync(process.execPath, [script, entoli, 'A'], {
      input: JSON.stringify(eisodos), encoding: 'utf8', env: { ...process.env, LOCALAPPDATA: f, PATH: f, Path: f },   // χωρίς gh: καμία αληθινή κλήση (ΡΟΗ-03)
    });
    const m = mnimiLoridon(join(f, 'Pagonis', 'lorides'));
    assert.equal(trexe('xekina', { prompt: 'σταμάτα, φτάνει για σήμερα' }).status, 0);
    assert.equal(m.pausi('Α'), true);
    assert.equal(m.diavase('Α').katastasi, 'pausi');
    assert.equal(apofasiStop({ L: 'Α', seira: SEIRA, pausi: m.pausi('Α'), tora: T0 }).exodos, null);
    const stop = trexe('stop', {});
    assert.equal(stop.status, 0);
    assert.equal(stop.stdout, '');   // κανένα block
    assert.equal(trexe('xekina', { prompt: 'συνέχισε' }).status, 0);
    assert.equal(m.pausi('Α'), false);
    // χωρίς παύση το Stop κοιτά το GitHub· εδώ δεν διαβάζεται ⇒ σταματά ως «adraneia» (ΡΟΗ-03: ποτέ βρόχος), όχι «pausi»
    assert.equal(trexe('stop', {}).stdout, '');
    assert.equal(m.diavase('Α').katastasi, 'adraneia');
    assert.match(m.diavase('Α').logos, /GitHub/);
  });
  test('όριο άπρακτης αναμονής: πάνω από 60′ συνεχώς ⇒ σταματά ως anamoni-orio', () => {
    const proig = (lepta) => ({ ora: new Date(T0 - 60_000).toISOString(), anamoniApo: new Date(T0 - lepta * 60_000).toISOString(), grammi: 'γ' });
    const mesa = apofasiStop({ L: 'Α', seira: SEIRA, proigoumeno: proig(59), tora: T0 });
    assert.equal(mesa.exodos.decision, 'block');
    assert.equal(mesa.simeio.anamoniApo, proig(59).anamoniApo);   // η μέτρηση συνεχίζει
    const exo = apofasiStop({ L: 'Α', seira: SEIRA, proigoumeno: proig(ORIO_ANAMONIS_MS / 60_000 + 1), tora: T0 });
    assert.equal(exo.exodos, null);
    assert.equal(exo.simeio.katastasi, 'anamoni-orio');
    // χωρίς anamoniApo (η λωρίδα δούλεψε στο μεταξύ) ⇒ καμία μέτρηση
    assert.equal(apofasiStop({ L: 'Α', seira: SEIRA, proigoumeno: { ora: 'x' }, tora: T0 }).exodos.decision, 'block');
  });
  test('ο κύκλος anamoni → zoi → stop κρατά τη μέτρηση· άλλο εργαλείο τη σβήνει', () => {
    const f = mkdtempSync(join(tmpdir(), 'lorides-'));
    const script = join(import.meta.dirname, '..', 'lorides.mjs');
    const trexe = (entoli, eisodos) => spawnSync(process.execPath, [script, entoli, 'A'], {
      input: JSON.stringify(eisodos), encoding: 'utf8', env: { ...process.env, LOCALAPPDATA: f },
    });
    const m = mnimiLoridon(join(f, 'Pagonis', 'lorides'));
    const apo = new Date(Date.now() - 61 * 60_000).toISOString();
    m.grapse('Α', { lorida: 'Α', ora: new Date().toISOString(), katastasi: 'anamoni', grammi: 'γ', anamoniApo: apo });
    trexe('zoi', { tool_input: { command: 'node "C:/pagonis-elegxoi/scripts/lorides.mjs" anamoni A' } });
    assert.equal(m.diavase('Α').anamoniApo, apo);
    assert.equal(trexe('stop', {}).stdout, '');
    assert.equal(m.diavase('Α').katastasi, 'anamoni-orio');
    m.grapse('Α', { lorida: 'Α', ora: new Date().toISOString(), katastasi: 'anamoni', grammi: 'γ', anamoniApo: apo });
    trexe('zoi', { tool_input: { command: 'git status' } });
    assert.equal(m.diavase('Α').anamoniApo, undefined);
  });
  test('έλεγχοι και αναγνώσεις κρατούν τη μέτρηση· δουλειά τη σβήνει', () => {
    const b = command => ({ tool_name: 'Bash', tool_input: { command } });
    for (const e of [b('node "C:/pagonis-elegxoi/scripts/lorides.mjs" pr B'), b('node C:\\pagonis-elegxoi\\scripts\\lorides.mjs anamoni A'),
      b('node C:/pagonis-elegxoi/scripts/anamoni_apofasis.mjs pagonis-bim 59 Α --mia'), b('node scripts/erotiseis_loridon.mjs anamoni 7'),
      b('node scripts/synexeia_loridas.mjs A'), { tool_name: 'Read' }, { tool_name: 'Grep' }]) assert.ok(ergaleioAnamonis(e), JSON.stringify(e));
    for (const e of [b('git status'), b('node lorides.mjs pr B && git commit -m x'), b('node scripts/erotiseis_loridon.mjs neo A q.md'),
      { tool_name: 'Edit' }, { tool_name: 'Write' }, {}]) assert.ok(!ergaleioAnamonis(e), JSON.stringify(e));
  });
  test('ο πραγματικός κύκλος pr → anamoni → stop με μέτρηση > 60′ ⇒ anamoni-orio', () => {
    const f = mkdtempSync(join(tmpdir(), 'lorides-'));
    const script = join(import.meta.dirname, '..', 'lorides.mjs');
    const trexe = (entoli, eisodos) => spawnSync(process.execPath, [script, entoli, 'B'], {
      input: JSON.stringify(eisodos), encoding: 'utf8', env: { ...process.env, LOCALAPPDATA: f },
    });
    const m = mnimiLoridon(join(f, 'Pagonis', 'lorides'));
    const apo = new Date(Date.now() - 5 * 60 * 60_000).toISOString();
    m.grapse('Β', { lorida: 'Β', ora: new Date().toISOString(), katastasi: 'anamoni', grammi: 'γ', anamoniApo: apo });
    trexe('zoi', { tool_name: 'Bash', tool_input: { command: 'node C:\\pagonis-elegxoi\\scripts\\lorides.mjs pr B' } });
    assert.equal(m.diavase('Β').anamoniApo, apo);
    trexe('zoi', { tool_name: 'Bash', tool_input: { command: 'node C:\\pagonis-elegxoi\\scripts\\lorides.mjs anamoni B' } });
    assert.equal(m.diavase('Β').anamoniApo, apo);
    assert.equal(trexe('stop', {}).stdout, '');
    assert.equal(m.diavase('Β').katastasi, 'anamoni-orio');
  });
  test('bot: ένα Telegram «τίποτα εφικτό για 60′»', () => {
    const e = new Map();
    const s = { lorida: 'Α', ora: new Date(T0).toISOString(), katastasi: 'anamoni-orio', logos: 'x', grammi: 'γ' };
    const m = minymataLoridon([{ L: 'Α', s }], e, T0 + 10 * ORIO_SIOPIS_MS);
    assert.equal(m.length, 1);
    assert.match(m[0], /💤 Λωρίδα Α: τίποτα εφικτό για 60′/);
    assert.deepEqual(minymataLoridon([{ L: 'Α', s }], e, T0 + 11 * ORIO_SIOPIS_MS), []);
  });
});

test('anamoni_apofasis --mia: μία ανάγνωση, σφάλμα = ΑΝΑΜΟΝΗ', () => {
  assert.equal(miaFora(() => ({ eidos: 'MERGED', sha: 'a' })), 'MERGED sha=a');
  assert.equal(miaFora(() => { throw new Error('δίκτυο'); }), 'ΑΝΑΜΟΝΗ');
});

test('.claude/settings.json: τα hooks της λωρίδας Β καλούν το lorides.mjs με φορητή διαδρομή και ο φρουρός είναι δεμένος (ΡΟΗ-05)', () => {
  const s = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', '.claude', 'settings.json'), 'utf8'));
  for (const [gegonos, entoli] of [['Stop', 'stop'], ['StopFailure', 'sfalma'], ['PostToolUse', 'zoi'], ['UserPromptSubmit', 'xekina'], ['Interrupt', 'pausi']]) {
    assert.equal(s.hooks[gegonos][0].hooks[0].command, `node "$CLAUDE_PROJECT_DIR/scripts/lorides.mjs" ${entoli} B`, gegonos);
  }
  assert.equal(s.hooks.PostToolUse[0].hooks[1].command, 'node "$CLAUDE_PROJECT_DIR/scripts/frouros_loridon.mjs" meta B');
  // Ο φρουρός: καταχώριση χωρίς matcher (όλα τα εργαλεία). Άλλες καταχωρίσεις (π.χ. Bash, ήσυχες εντολές) επιτρέπονται.
  const frouros = s.hooks.PreToolUse.filter((h) => h.hooks.some((x) => x.command === 'node "$CLAUDE_PROJECT_DIR/scripts/frouros_loridon.mjs" prin B'));
  assert.equal(frouros.length, 1, 'ο φρουρός δεμένος ακριβώς μία φορά στο PreToolUse');
  assert.equal(frouros[0].matcher, undefined, 'ο φρουρός ισχύει για κάθε εργαλείο');
  assert.ok(!JSON.stringify(s).includes('C:/'), 'καμία διαδρομή Windows στα hooks');
});

test('AGENTS.md σύντομο, με παραπομπές στα docs/', () => {
  const riza = join(import.meta.dirname, '..', '..');
  const a = readFileSync(join(riza, 'AGENTS.md'), 'utf8');
  assert.ok(a.length < 8000, `${a.length} χαρακτήρες`);
  assert.match(a, /docs\/lorides\.md/);
  assert.match(a, /docs\/egkriseis\.md/);
  assert.match(readFileSync(join(riza, 'docs', 'lorides.md'), 'utf8'), /ΡΟΗ-03/);
  assert.match(readFileSync(join(riza, 'docs', 'egkriseis.md'), 'utf8'), /ΠΥΛΗ-04/);
});

test('ΡΟΗ-05: effortLevel medium, ενότητα στο docs/lorides.md και Compact instructions στο AGENTS.md (< 60 γραμμές)', () => {
  const riza = join(import.meta.dirname, '..', '..');
  assert.equal(JSON.parse(readFileSync(join(riza, '.claude', 'settings.json'), 'utf8')).effortLevel, 'medium');
  assert.match(readFileSync(join(riza, 'docs', 'lorides.md'), 'utf8'), /## ΡΟΗ-05 — οικονομία tokens/);
  const a = readFileSync(join(riza, 'AGENTS.md'), 'utf8');
  assert.match(a, /## Compact instructions/);
  assert.ok(a.trimEnd().split('\n').length < 60, 'AGENTS.md < 60 γραμμές');
});
