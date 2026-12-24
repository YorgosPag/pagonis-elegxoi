// ΠΥΛΗ-Γ (#436): η πύλη του bot (pyli_g.mjs). Ψεύτικο gh και ψεύτικο Telegram· καμία κλήση στα πραγματικά.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { EventEmitter } from 'node:events';
import { describe, test } from 'node:test';
import { APOTHETIRIA, ERGASIA_TELEGRAM, ETIKETES, REPO } from '../egkriseis_koina.mjs';
import {
  ANAMONI_ANOIGMATOS_MS, ELEGXOS_DEKTO, KATHE_PYLI_MS, SFALMATA_GIA_EIDOPOIISI, ergatisPylis, ghPylis, gyrosPylis, mnimiPylisSeArxeio,
  mnimiPylisStiMnimi, oraAnoigmatos, prepeiEidopoiisiSfalmatos, simansiEktosArxis, tiPrepei, vroxosPylis,
} from '../pyli_g.mjs';
import { apofasiElegxouClaude, simadi } from '../telegram_pr_minima.mjs';

const SHA = 'a'.repeat(40), SHA2 = 'b'.repeat(40);
const PRASINOI = [{ name: 'dokimes', status: 'completed', conclusion: 'success' }];
const TREXOUN = [{ name: 'dokimes', status: 'in_progress', conclusion: null }];
const elegxos = (apofasi, sha, ora = '2026-12-23T10:00:00Z') => ({
  author_association: 'OWNER', created_at: ora, html_url: 'https://x/c', body: `<!-- elegxos-claude apofasi=${apofasi} sha=${sha} -->\nΈλεγχος Claude`,
});
const neoPR = (x = {}) => ({
  n: 7, sha: SHA, klados: 'claude/x', titlos: 'Τίτλος', url: 'https://github.com/x/pull/7', soma: 'Closes #1',
  etiketes: [], draft: false, elegxoi: PRASINOI, plithos: 1, ...x,
});

describe('tiPrepei (καθαρή λογική)', () => {
  test('ΔΕΚΤΟ για το head ⇒ success', () => {
    const t = tiPrepei(neoPR(), apofasiElegxouClaude([elegxos('dekto', SHA)], SHA));
    assert.equal(t.status.state, 'success');
    assert.equal(t.afairesi, false);
  });
  test('χωρίς σχόλιο ⇒ pending, η ετικέτα μένει', () => {
    const t = tiPrepei(neoPR({ etiketes: [ETIKETES.elegxthike] }), apofasiElegxouClaude([], SHA));
    assert.equal(t.status.state, 'pending');
    assert.equal(t.afairesi, false);
  });
  test('ΑΛΛΑΓΕΣ ⇒ pending', () => {
    const t = tiPrepei(neoPR(), apofasiElegxouClaude([elegxos('allages', SHA)], SHA));
    assert.equal(t.status.state, 'pending');
    assert.match(t.status.perigrafi, /αλλαγές/);
  });
  test('ΔΕΚΤΟ για παλιό sha + ετικέτα ⇒ pending και αφαίρεση της ετικέτας', () => {
    const t = tiPrepei(neoPR({ sha: SHA2, etiketes: [ETIKETES.elegxthike] }), apofasiElegxouClaude([elegxos('dekto', SHA)], SHA2));
    assert.equal(t.status.state, 'pending');
    assert.equal(t.afairesi, true);
  });
  test('η ετικέτα μόνη της δεν δίνει success', () => {
    const t = tiPrepei(neoPR({ etiketes: [ETIKETES.elegxthike] }), apofasiElegxouClaude([], SHA));
    assert.equal(t.status.state, 'pending');
  });
  test('ΠΥΛΗ-02: kanonas/ μόνο με mitroo/ ⇒ success χωρίς ΔΕΚΤΟ', () => {
    const t = tiPrepei(neoPR({ klados: 'kanonas/k1', diadromes: ['mitroo/K-1.json'] }), apofasiElegxouClaude([], SHA));
    assert.equal(t.status.state, 'success');
    assert.equal(t.etoimo, null);
  });
  test('kanonas/ με αρχείο εκτός mitroo/ ⇒ pending', () => {
    const t = tiPrepei(neoPR({ klados: 'kanonas/k1', diadromes: ['mitroo/K-1.json', 'scripts/x.mjs'] }), apofasiElegxouClaude([], SHA));
    assert.equal(t.status.state, 'pending');
  });
  test('kanonas/ με άγνωστη λίστα αρχείων ⇒ pending', () => {
    const t = tiPrepei(neoPR({ klados: 'kanonas/k1', diadromes: null }), apofasiElegxouClaude([], SHA));
    assert.equal(t.status.state, 'pending');
  });
  test('ΠΥΛΗ-05: ΔΕΚΤΟ + ετικέτα + πράσινοι ⇒ έτοιμο, μία φορά ανά έκδοση', () => {
    const pr = neoPR({ etiketes: [ETIKETES.elegxthike] });
    const a = apofasiElegxouClaude([elegxos('dekto', SHA)], SHA);
    const t = tiPrepei(pr, a);
    assert.equal(t.etoimo.giati, null);
    assert.equal(t.etoimo.sim, simadi(SHA, true));
    assert.equal(tiPrepei(pr, a, { ixnoi: [`κείμενο\n${simadi(SHA, true)}`] }).etoimo, null);
  });
  test('ΠΥΛΗ-05: όσο τρέχουν οι έλεγχοι ⇒ κανένα μήνυμα', () => {
    const t = tiPrepei(neoPR({ etiketes: [ETIKETES.elegxthike], elegxoi: TREXOUN }), apofasiElegxouClaude([elegxos('dekto', SHA)], SHA));
    assert.equal(t.etoimo, null);
  });
  test('ΠΥΛΗ-05: κόκκινοι ⇒ «δεν είναι έτοιμο» με το γιατί', () => {
    const kokkinoi = [{ name: 'dokimes', status: 'completed', conclusion: 'failure' }];
    const t = tiPrepei(neoPR({ etiketes: [ETIKETES.elegxthike], elegxoi: kokkinoi }), apofasiElegxouClaude([elegxos('dekto', SHA)], SHA));
    assert.ok(t.etoimo.giati);
    assert.equal(t.etoimo.sim, simadi(SHA, false));
  });
  test('οι δικοί μας έλεγχοι δεν μετρούν («τρέχει» το dekto-syntonisti δεν κρατά το μήνυμα)', () => {
    const elegxoi = [...PRASINOI, { context: ELEGXOS_DEKTO, state: 'PENDING' }, { name: ERGASIA_TELEGRAM, status: 'in_progress' }];
    const t = tiPrepei(neoPR({ etiketes: [ETIKETES.elegxthike], elegxoi }), apofasiElegxouClaude([elegxos('dekto', SHA)], SHA));
    assert.equal(t.etoimo?.giati, null);
  });
});

describe('oraAnoigmatos', () => {
  test('πράσινοι ⇒ τώρα· τρέχουν ⇒ περιμένει ως 20′', () => {
    assert.equal(oraAnoigmatos(PRASINOI, 0, 1), true);
    assert.equal(oraAnoigmatos(TREXOUN, 0, ANAMONI_ANOIGMATOS_MS - 1), false);
    assert.equal(oraAnoigmatos(TREXOUN, 0, ANAMONI_ANOIGMATOS_MS), true);
    assert.equal(oraAnoigmatos([], 0, 1), false);
  });
});

/** Ψεύτικο gh ανά repository: τα PR και τα σχόλια ζουν σε πίνακες· κάθε κλήση καταγράφεται. */
function pseytiko({ prs = { [REPO]: [] }, sxolia = {}, sfalmaAnoixta = new Set() } = {}) {
  const kliseis = [], minimata = [], log = [];
  const gh = repo => ({
    anoixta() {
      if (sfalmaAnoixta.has(repo)) throw new Error('δίκτυο');
      return (prs[repo] || []).map(p => ({ ...p, etiketes: [...p.etiketes] }));
    },
    diadromes: () => ['mitroo/K-1.json'],
    sxolia: n => sxolia[`${repo}#${n}`] || [],
    status: (sha, state, perigrafi) => kliseis.push(['status', repo, sha, state, perigrafi]),
    afairese: (n, e) => kliseis.push(['afairese', repo, n, e]),
    prosthese: (n, e) => kliseis.push(['prosthese', repo, n, e]),
    sxolio(n, k) { kliseis.push(['sxolio', repo, n]); (sxolia[`${repo}#${n}`] ||= []).push({ author_association: 'OWNER', body: k }); },
  });
  const tg = async (methodos, soma) => { minimata.push({ methodos, ...soma }); return true; };
  return { kliseis, minimata, log, d: { gh, tg, chatId: 1, log: m => log.push(m) } };
}

describe('gyrosPylis', () => {
  test('πρώτη εκκίνηση: τα ήδη ανοιχτά PR χωρίς μήνυμα ανοίγματος· status στέλνεται', async () => {
    const p = pseytiko({ prs: { [REPO]: [neoPR()] } });
    await gyrosPylis({ ...p.d, mnimi: mnimiPylisStiMnimi(true) });
    assert.equal(p.minimata.length, 0);
    assert.deepEqual(p.kliseis.find(k => k[0] === 'status').slice(3, 4), ['pending']);
  });
  test('νέο PR: μήνυμα «🔔 Έγκριση PR» με κουμπιά μία φορά + ετικέτα anamoni', async () => {
    const p = pseytiko({ prs: { [REPO]: [neoPR()] } });
    const d = { ...p.d, mnimi: mnimiPylisStiMnimi(false) };
    await gyrosPylis(d);
    await gyrosPylis(d);
    assert.equal(p.minimata.length, 1);
    assert.match(p.minimata[0].text, /Έγκριση PR/);
    assert.ok(p.minimata[0].reply_markup.inline_keyboard[0].length === 2);
    assert.equal(p.kliseis.filter(k => k[0] === 'prosthese' && k[3] === ETIKETES.anamoni).length, 1);
  });
  test('νέο PR με ελέγχους που τρέχουν: περιμένει', async () => {
    const p = pseytiko({ prs: { [REPO]: [neoPR({ elegxoi: TREXOUN })] } });
    let tora = 1_000;
    const d = { ...p.d, mnimi: mnimiPylisStiMnimi(false), tora: () => tora };
    await gyrosPylis(d);
    assert.equal(p.minimata.length, 0);
    tora += ANAMONI_ANOIGMATOS_MS;
    await gyrosPylis(d);
    assert.equal(p.minimata.length, 1);
  });
  test('το status στέλνεται μόνο όταν αλλάζει', async () => {
    const p = pseytiko({ prs: { [REPO]: [neoPR()] } });
    const d = { ...p.d, mnimi: mnimiPylisStiMnimi(true) };
    await gyrosPylis(d);
    await gyrosPylis(d);
    assert.equal(p.kliseis.filter(k => k[0] === 'status').length, 1);
  });
  test('νέο commit μετά το ΔΕΚΤΟ: αφαίρεση της elegxthike-claude και pending στο νέο head', async () => {
    const prs = { [REPO]: [neoPR({ sha: SHA2, etiketes: [ETIKETES.elegxthike] })] };
    const p = pseytiko({ prs, sxolia: { [`${REPO}#7`]: [elegxos('dekto', SHA)] } });
    await gyrosPylis({ ...p.d, mnimi: mnimiPylisStiMnimi(true) });
    assert.deepEqual(p.kliseis.find(k => k[0] === 'afairese'), ['afairese', REPO, 7, ETIKETES.elegxthike]);
    const st = p.kliseis.find(k => k[0] === 'status');
    assert.equal(st[2], SHA2);
    assert.equal(st[3], 'pending');
    assert.equal(p.minimata.length, 0);   // χωρίς ετικέτα πια: κανένα «έτοιμο»
  });
  test('ΔΕΚΤΟ + ετικέτα: success και ΠΥΛΗ-05 μία φορά (το ίχνος γράφεται στο PR)', async () => {
    const prs = { [REPO]: [neoPR({ etiketes: [ETIKETES.elegxthike] })] };
    const p = pseytiko({ prs, sxolia: { [`${REPO}#7`]: [elegxos('dekto', SHA)] } });
    const d = { ...p.d, mnimi: mnimiPylisStiMnimi(true) };
    await gyrosPylis(d);
    await gyrosPylis(d);
    assert.equal(p.kliseis.find(k => k[0] === 'status')[3], 'success');
    const etoima = p.minimata.filter(m => /έτοιμο για έγκριση/.test(m.text));
    assert.equal(etoima.length, 1);
    assert.ok(etoima[0].reply_markup);
    assert.equal(p.kliseis.filter(k => k[0] === 'sxolio').length, 1);
  });
  test('draft PR: τίποτα', async () => {
    const p = pseytiko({ prs: { [REPO]: [neoPR({ draft: true })] } });
    await gyrosPylis({ ...p.d, mnimi: mnimiPylisStiMnimi(false) });
    assert.equal(p.kliseis.length + p.minimata.length, 0);
  });
  test('σφάλμα σε ένα repository δεν σταματά τα άλλα· ο γύρος δεν πετά', async () => {
    const p = pseytiko({ prs: { [REPO]: [neoPR()], [APOTHETIRIA.b]: [neoPR({ n: 9 })] }, sfalmaAnoixta: new Set([REPO]) });
    const r = await gyrosPylis({ ...p.d, mnimi: mnimiPylisStiMnimi(true) });
    assert.deepEqual(Object.keys(r), [`${APOTHETIRIA.b}#9`]);
    assert.ok(p.log.some(m => m.includes('δίκτυο')));
  });
  test('σφάλμα σε ένα PR ⇒ «sfalma» για αυτό, τα υπόλοιπα συνεχίζουν', async () => {
    const p = pseytiko({ prs: { [REPO]: [neoPR(), neoPR({ n: 8 })] } });
    const gh0 = p.d.gh;
    p.d.gh = repo => ({ ...gh0(repo), sxolia: n => { if (n === 7) throw new Error('χάλασε'); return []; } });
    const r = await gyrosPylis({ ...p.d, mnimi: mnimiPylisStiMnimi(true) });
    assert.equal(r[`${REPO}#7`], 'sfalma');
    assert.ok(Array.isArray(r[`${REPO}#8`]));
  });
});

describe('σήμανση ΔΕΚΤΟ εκτός αρχής (#446)', () => {
  const ektos = (sha, x = {}) => ({ author_association: 'OWNER', created_at: '2026-12-23T11:00:00Z',
    body: `Έλεγχος Claude: ΔΕΚΤΟ (${sha})\n\nκείμενο\n<!-- elegxos-claude apofasi=dekto sha=${sha} -->`, ...x });
  test('simansiEktosArxis: μόνο μέλος, μόνο αυτό το sha, μόνο εκτός αρχής', () => {
    assert.equal(simansiEktosArxis([ektos(SHA)], SHA), true);
    assert.equal(simansiEktosArxis([ektos(SHA2)], SHA), false);
    assert.equal(simansiEktosArxis([ektos(SHA, { author_association: 'NONE' })], SHA), false);
    assert.equal(simansiEktosArxis([elegxos('dekto', SHA)], SHA), false);
    assert.equal(simansiEktosArxis([], 'oxi-sha'), false);
  });
  test('δεν μετρά ως ΔΕΚΤΟ (αγκύρωση #109)· το status εξηγεί γιατί και το log το γράφει μία φορά', async () => {
    assert.equal(apofasiElegxouClaude([ektos(SHA)], SHA).eidos, 'kanena');
    const p = pseytiko({ prs: { [REPO]: [neoPR()] }, sxolia: { [`${REPO}#7`]: [ektos(SHA)] } });
    const d = { ...p.d, mnimi: mnimiPylisStiMnimi(true) };
    await gyrosPylis(d);
    await gyrosPylis(d);
    const st = p.kliseis.filter(k => k[0] === 'status');
    assert.equal(st.length, 1);
    assert.equal(st[0][3], 'pending');
    assert.match(st[0][4], /δεν είναι στην αρχή του σχολίου/);
    assert.ok(st[0][4].length <= 140);
    assert.equal(p.log.filter(m => /εκτός πρώτης γραμμής/.test(m)).length, 1);
  });
  test('νεότερο σωστό ΔΕΚΤΟ: success, χωρίς την εξήγηση', async () => {
    const p = pseytiko({ prs: { [REPO]: [neoPR()] }, sxolia: { [`${REPO}#7`]: [ektos(SHA), elegxos('dekto', SHA, '2026-12-23T12:00:00Z')] } });
    await gyrosPylis({ ...p.d, mnimi: mnimiPylisStiMnimi(true) });
    const st = p.kliseis.find(k => k[0] === 'status');
    assert.equal(st[3], 'success');
  });
});

describe('mnimiPylisSeArxeio', () => {
  test('krata γράφει το αρχείο (κλεισμένο PR φεύγει και από τον δίσκο)', () => {
    const f = mkdtempSync(join(tmpdir(), 'pyli-g-'));
    try {
      const arxeio = join(f, 'pyli_g.json');
      const m = mnimiPylisSeArxeio(arxeio);
      m.vale('r#1', { protoeida: 5, stalthike: true });
      m.vale('r#2', { protoeida: 6, stalthike: true });
      m.krata(new Set(['r#1']));
      assert.deepEqual(Object.keys(JSON.parse(readFileSync(arxeio, 'utf8')).anoigmata), ['r#1']);
    } finally { rmSync(f, { recursive: true, force: true }); }
  });
  test('χωρίς αρχείο = αρχική· γράφει και ξαναδιαβάζει· κρατά μόνο τα ανοιχτά', () => {
    const f = mkdtempSync(join(tmpdir(), 'pyli-g-'));
    try {
      const arxeio = join(f, 'yp', 'pyli_g.json');
      const m = mnimiPylisSeArxeio(arxeio);
      assert.equal(m.arxiki(), true);
      m.vale('r#1', { protoeida: 5, stalthike: true });
      m.vale('r#2', { protoeida: 6, stalthike: false });
      m.krata(new Set(['r#1']));
      m.vale('r#1', { protoeida: 5, stalthike: true });
      const m2 = mnimiPylisSeArxeio(arxeio);
      assert.equal(m2.arxiki(), false);
      assert.deepEqual(m2.anoigma('r#1'), { protoeida: 5, stalthike: true });
      assert.equal(m2.anoigma('r#2'), undefined);
      assert.deepEqual(Object.keys(JSON.parse(readFileSync(arxeio, 'utf8')).anoigmata), ['r#1']);
    } finally { rmSync(f, { recursive: true, force: true }); }
  });
});

describe('ghPylis (ψεύτικο spawnSync)', () => {
  test('status: POST statuses/<sha> με context dekto-syntonisti', () => {
    const kl = [];
    const trexe = (cmd, args) => { kl.push([cmd, ...args]); return { status: 0, stdout: '{}' }; };
    ghPylis(REPO, trexe).status(SHA, 'success', 'x'.repeat(200), 'https://u');
    const a = kl[0];
    assert.equal(a[0], 'gh');
    assert.ok(a.includes(`repos/${REPO}/statuses/${SHA}`));
    assert.ok(a.includes(`context=${ELEGXOS_DEKTO}`));
    assert.ok(a.includes('state=success'));
    assert.equal(a.find(x => x.startsWith('description=')).length, 'description='.length + 140);
  });
  test('anoixta: μετατροπή του gh pr list', () => {
    const json = [{ number: 3, headRefOid: SHA, headRefName: 'claude/y', title: 't', url: 'u', body: null,
      labels: [{ name: 'apo-claude' }], isDraft: false, statusCheckRollup: PRASINOI, changedFiles: 2 }];
    const pr = ghPylis(REPO, () => ({ status: 0, stdout: JSON.stringify(json) })).anoixta()[0];
    assert.deepEqual([pr.n, pr.sha, pr.klados, pr.soma, pr.etiketes, pr.plithos], [3, SHA, 'claude/y', '', ['apo-claude'], 2]);
  });
  test('αποτυχία του gh ⇒ σφάλμα με το μήνυμα· diadromes ⇒ null', () => {
    const g = ghPylis(REPO, () => ({ status: 1, stderr: 'HTTP 502' }));
    assert.throws(() => g.anoixta(), /HTTP 502/);
    assert.equal(g.diadromes(1, 1), null);
  });
  test('#576: χωρίς stdin (ποτέ δεν περιμένει είσοδο)', () => {
    const kl = [];
    const trexe = (cmd, args, epiloges) => { kl.push(epiloges); return { status: 0, stdout: '{}' }; };
    ghPylis(REPO, trexe).status(SHA, 'success', 'x');
    assert.deepEqual(kl[0].stdio, ['ignore', 'pipe', 'pipe']);
  });
  test('#576: αποτυχία και μετά επιτυχία ⇒ ξαναδοκιμάζει αντί να σταματήσει αμέσως', () => {
    let kliseis = 0;
    const trexe = () => { kliseis++; return kliseis < 2 ? { status: 1, stderr: 'ETIMEDOUT' } : { status: 0, stdout: '{}' }; };
    assert.doesNotThrow(() => ghPylis(REPO, trexe).status(SHA, 'success', 'x'));
    assert.equal(kliseis, 2);
  });
  test('#576: αποτυχία σε όλες τις προσπάθειες ⇒ σφάλμα με το τελευταίο μήνυμα', () => {
    let kliseis = 0;
    const trexe = () => { kliseis++; return { status: 1, stderr: `ETIMEDOUT ${kliseis}` }; };
    assert.throws(() => ghPylis(REPO, trexe).anoixta(), /ETIMEDOUT 3/);
    assert.equal(kliseis, 3);   // 1 πρώτη + 2 επαναλήψεις
  });
});

describe('#576: ειδοποίηση Telegram μετά από συνεχόμενα σφάλματα ανάγνωσης', () => {
  test('prepeiEidopoiisiSfalmatos: μόνο στο όριο, μία φορά ανά σειρά αποτυχιών', () => {
    const sinexomena = new Map(), stalthike = new Set();
    for (let n = 1; n < SFALMATA_GIA_EIDOPOIISI; n++) {
      sinexomena.set(REPO, n);
      assert.equal(prepeiEidopoiisiSfalmatos(sinexomena, stalthike, REPO), false);
    }
    sinexomena.set(REPO, SFALMATA_GIA_EIDOPOIISI);
    assert.equal(prepeiEidopoiisiSfalmatos(sinexomena, stalthike, REPO), true);
    sinexomena.set(REPO, SFALMATA_GIA_EIDOPOIISI + 1);
    assert.equal(prepeiEidopoiisiSfalmatos(sinexomena, stalthike, REPO), false);   // δεν ξαναστέλνει κάθε γύρο
  });
  test('gyrosPylis: μήνυμα Telegram στο όριο των συνεχόμενων σφαλμάτων, μία φορά· η επιτυχία μηδενίζει το μέτρημα', async () => {
    const sfalma = new Set([REPO]);
    const p = pseytiko({ prs: { [REPO]: [] }, sfalmaAnoixta: sfalma });
    const d = { ...p.d, mnimi: mnimiPylisStiMnimi(true) };
    for (let i = 0; i < SFALMATA_GIA_EIDOPOIISI; i++) await gyrosPylis(d);
    assert.equal(p.minimata.length, 1);
    assert.match(p.minimata[0].text, new RegExp(`${SFALMATA_GIA_EIDOPOIISI} συνεχόμενους γύρους`));
    await gyrosPylis(d);   // ίδιο σφάλμα, πάνω από το όριο: δεν ξαναστέλνει
    assert.equal(p.minimata.length, 1);
    sfalma.delete(REPO);
    await gyrosPylis(d);   // διαβάστηκε: μηδενίζει το μέτρημα
    sfalma.add(REPO);
    for (let i = 0; i < SFALMATA_GIA_EIDOPOIISI - 1; i++) await gyrosPylis(d);
    assert.equal(p.minimata.length, 1);   // ακόμα κάτω από το νέο όριο
    await gyrosPylis(d);
    assert.equal(p.minimata.length, 2);   // νέα σειρά αποτυχιών ⇒ νέα ειδοποίηση
  });
});

describe('ruleset του main (.github/ruleset-main.json)', () => {
  const riza = new URL('../../', import.meta.url);
  const r = JSON.parse(readFileSync(new URL('.github/ruleset-main.json', riza), 'utf8'));
  const kanones = Object.fromEntries(r.rules.map(k => [k.type, k]));
  const elegxoi = kanones.required_status_checks.parameters.required_status_checks;
  test('required dekto-syntonisti (από οποιαδήποτε πηγή: το βάζει το bot), χωρίς παράκαμψη / force push / διαγραφή', () => {
    assert.equal(r.enforcement, 'active');
    assert.deepEqual(r.bypass_actors, []);
    assert.ok(kanones.deletion && kanones.non_fast_forward);
    const dekto = elegxoi.find(c => c.context === ELEGXOS_DEKTO);
    assert.ok(dekto);
    assert.equal(dekto.integration_id, undefined);
  });
  test('οι υπόλοιποι απαιτούμενοι έλεγχοι υπάρχουν ως εργασίες του elegxoi-pr.yml', () => {
    const yml = readFileSync(new URL('.github/workflows/elegxoi-pr.yml', riza), 'utf8');
    const ergasies = new Set([...yml.matchAll(/^ {4}name: (\S+)$/gm)].map(m => m[1]));
    for (const c of elegxoi) if (c.context !== ELEGXOS_DEKTO) assert.ok(ergasies.has(c.context), c.context);
  });
});

describe('πύλη σε δικό της worker (#446): ανεξάρτητη από τα αργά βήματα του βρόχου', () => {
  test('vroxosPylis: γύρος, αναμονή KATHE_PYLI_MS, ξανά· σφάλμα γύρου δεν σταματά τον βρόχο', async () => {
    const p = pseytiko({ prs: { [REPO]: [neoPR()] }, sfalmaAnoixta: new Set([REPO]) });
    const anamones = [];
    let gyroi = 0;
    await vroxosPylis({ ...p.d, mnimi: mnimiPylisStiMnimi(true) }, {
      perimene: async ms => { anamones.push(ms); },
      synexise: () => gyroi++ < 5,
    });
    assert.deepEqual(anamones, [KATHE_PYLI_MS, KATHE_PYLI_MS]);
    assert.ok(p.log.length >= 1);
  });
  test('vroxosPylis: εξαίρεση του γύρου πιάνεται, γράφεται «✗ πύλη» και ο βρόχος συνεχίζει', async () => {
    const log = [];
    let gyroi = 0, proti = true;
    const d = { gh: () => { throw new Error('gh'); }, mnimi: mnimiPylisStiMnimi(true),
      log: m => { if (proti) { proti = false; throw new Error('σπασμένο log'); } log.push(m); } };
    await vroxosPylis(d, { perimene: async () => {}, synexise: () => gyroi++ < 3 });
    assert.ok(log.some(m => /^✗ πύλη: σπασμένο log/.test(m)));
    assert.equal(gyroi, 4);
  });
  const pseytikosWorker = () => Object.assign(new EventEmitter(), { termatistike: false, unref() {}, async terminate() { this.termatistike = true; this.emit('exit', 1); } });
  test('ergatisPylis: τα log του worker πάνε στο log του bot· stamata τον τερματίζει χωρίς μήνυμα σφάλματος', async () => {
    const w = pseytikosWorker(), log = [];
    const e = ergatisPylis({ ftiaxe: () => w, log: m => log.push(m) });
    assert.equal(e.zei(), true);
    w.emit('message', { log: 'status-pending' });
    w.emit('message', { allo: 1 });
    await e.stamata();
    assert.equal(w.termatistike, true);
    assert.equal(e.zei(), false);
    assert.deepEqual(log, ['status-pending']);
  });
  test('ergatisPylis: worker που πέφτει ⇒ zei() false (η πύλη ξανατρέχει στον βρόχο) και γράφεται στο log', () => {
    for (const ti of ['error', 'exit']) {
      const w = pseytikosWorker(), log = [];
      const e = ergatisPylis({ ftiaxe: () => w, log: m => log.push(m) });
      w.emit(ti, ti === 'error' ? new Error('boom') : 1);
      assert.equal(e.zei(), false);
      assert.match(log[0], /τρέχει μέσα στον βρόχο/);
    }
  });
  test('ergatisPylis: worker που δεν ξεκινά ⇒ zei() false, χωρίς εξαίρεση', async () => {
    const log = [];
    const e = ergatisPylis({ ftiaxe: () => { throw new Error('όχι'); }, log: m => log.push(m) });
    assert.equal(e.zei(), false);
    await e.stamata();
    assert.match(log[0], /δεν ξεκίνησε/);
  });
  test('pyli_g_ergatis.mjs: έξω από worker δεν κάνει τίποτα· ο βρόχος του bot δεν τρέχει την πύλη όσο ζει ο worker', async () => {
    await import('../pyli_g_ergatis.mjs');
    const kodikas = readFileSync(new URL('../egkriseis_telegram.mjs', import.meta.url), 'utf8');
    assert.match(kodikas, /if \(!ergatis\.zei\(\) && Date\.now\(\) >= epomeniPyli\)/);
    assert.match(kodikas, /finally \{ await ergatis\.stamata\(\); closeSync\(fd\)/);   // πριν φύγει η κλειδαριά: κανένα διπλό μήνυμα
    assert.doesNotMatch(readFileSync(new URL('../pyli_g_ergatis.mjs', import.meta.url), 'utf8'), /process\.argv|readFileSync/);
  });
});
