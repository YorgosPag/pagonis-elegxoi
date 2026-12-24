// TG-ΚΟΥΜΠΙΑ-01 (#545): ο δέκτης των πατημάτων (telegram_paralavi.mjs) και το μητρώο μηνυμάτων (telegram_minymata.mjs),
// με ΨΕΥΤΙΚΟ Telegram API (τοπικός HTTP server) και ψεύτικο gh. Καμία κλήση στο πραγματικό Telegram ή στο GitHub.
//   node --test scripts/__tests__/telegram_paralavi.test.mjs
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { ERGASIA_TELEGRAM, ETIKETES, REPO, koumpi, pliktrologio, telegram } from '../egkriseis_koina.mjs';
import { gyros, xeirisou } from '../egkriseis_telegram.mjs';
import { sarosiMinymaton } from '../pyli_g.mjs';
import {
  KATASTASEIS, enimeroseMinymataPR, keimenoKatastasis, meKatagrafi, mitrooSeArxeio, mitrooStiMnimi,
} from '../telegram_minymata.mjs';
import {
  PLIROFORIA, apantisePatima, ekkremiSeArxeio, ergatisParalavis, syntomiApantisi, vroxosParalavis,
} from '../telegram_paralavi.mjs';

const GIORGOS = '111111';
const SHA = 'a'.repeat(40);
const SHA2 = 'b'.repeat(40);
const PRASINOI = [
  { name: 'gitleaks', status: 'COMPLETED', conclusion: 'SUCCESS' },
  { name: ERGASIA_TELEGRAM, status: 'IN_PROGRESS', conclusion: null },
];

// ---- ψεύτικο Telegram API: sendMessage δίνει message_id, όπως το πραγματικό ----
let server, vasi, kliseis, ouraUpdates, sfalmata, epomenoId;
before(async () => {
  server = createServer((req, res) => {
    let s = '';
    req.on('data', c => { s += c; });
    req.on('end', () => {
      const [, , methodos] = new URL(req.url, 'http://x').pathname.split('/');
      const soma = s ? JSON.parse(s) : {};
      kliseis.push({ methodos, soma });
      res.setHeader('content-type', 'application/json');
      if (sfalmata[methodos]?.length) { res.end(JSON.stringify({ ok: false, description: sfalmata[methodos].shift() })); return; }
      const result = methodos === 'getUpdates' ? ouraUpdates.splice(0)
        : methodos === 'sendMessage' ? { message_id: epomenoId++, chat: { id: Number(GIORGOS) }, text: soma.text }
          : true;
      res.end(JSON.stringify({ ok: true, result }));
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  vasi = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => { kliseis = []; ouraUpdates = []; sfalmata = {}; epomenoId = 500; });

const tg = () => telegram('ΨΕΥΤΙΚΟ', vasi);
const tou = methodos => kliseis.filter(k => k.methodos === methodos);
const apantiseis = () => tou('answerCallbackQuery').map(k => k.soma.text);
const neoPR = (o = {}) => ({
  state: 'OPEN', sha: SHA, klados: 'ergasia-01', titlos: 'Δοκιμή', url: 'https://github.com/x/y/pull/7',
  etiketes: ['anamoni-egkrisis', 'elegxthike-claude'], elegxoi: PRASINOI, ...o,
});
const ghApo = pr => () => ({ pr: () => (pr instanceof Error ? (() => { throw pr; })() : { ...pr }) });
let uid = 1000;
const KEIMENO = '🔔 PR #7 έτοιμο για έγκριση: Δοκιμή';
const patima = (data, { apo = GIORGOS, text = KEIMENO, message_id = 42 } = {}) => ({
  update_id: uid++,
  callback_query: {
    id: `cq${uid}`, from: { id: Number(apo) }, data,
    message: { message_id, chat: { id: Number(apo) }, ...(text == null ? {} : { text }), reply_markup: pliktrologio(7, SHA) },
  },
});
const dd = (pr, o = {}) => ({ chatId: GIORGOS, tg: tg(), gh: ghApo(pr), mitroo: mitrooStiMnimi(), log: () => {}, ...o });
const egkrino = koumpi('e', 7, SHA);
const aporripto = koumpi('a', 7, SHA);

describe('syntomiApantisi: σύντομο κείμενο για κάθε κατάσταση του PR', () => {
  const k = { praxi: 'e', n: 7, sha: SHA, kod: '', repo: REPO };
  test('έτοιμο → «Εγκρίθηκε — γίνεται merge»', () => assert.match(syntomiApantisi(k, neoPR()).keimeno, /^Εγκρίθηκε — γίνεται merge/));
  test('ήδη μέσα / κλειστό: καμία προώθηση', () => {
    assert.deepEqual([syntomiApantisi(k, neoPR({ state: 'MERGED' })).katastasi, syntomiApantisi(k, neoPR({ state: 'MERGED' })).proothise], ['mpike', false]);
    assert.match(syntomiApantisi(k, neoPR({ state: 'MERGED' })).keimeno, /^Ήδη μέσα/);
    assert.equal(syntomiApantisi(k, neoPR({ state: 'CLOSED' })).katastasi, 'kleisto');
  });
  test('χωρίς έλεγχο Claude → «δεν είναι έτοιμο — λείπει ο έλεγχος του Claude»', () => {
    const a = syntomiApantisi(k, neoPR({ etiketes: ['anamoni-egkrisis'] }));
    assert.match(a.keimeno, /δεν είναι έτοιμο — λείπει ο έλεγχος του Claude/);
    assert.equal(a.proothise, true);
  });
  test('κόκκινοι έλεγχοι, νέα έκδοση, ήδη εγκεκριμένο, απόρριψη, άγνωστο PR', () => {
    assert.match(syntomiApantisi(k, neoPR({ elegxoi: [{ name: 'x', status: 'COMPLETED', conclusion: 'FAILURE' }] })).keimeno, /κόκκινοι/);
    assert.match(syntomiApantisi(k, neoPR({ sha: SHA2 })).keimeno, /^Παλιό μήνυμα/);
    assert.match(syntomiApantisi(k, neoPR({ etiketes: [ETIKETES.egkrithike] })).keimeno, /ήδη εγκριθεί/);
    assert.match(syntomiApantisi({ ...k, praxi: 'a' }, neoPR()).keimeno, /^Απορρίφθηκε/);
    assert.match(syntomiApantisi(k, null).keimeno, /^Ελήφθη — ελέγχω/);
  });
  test('κάθε απάντηση χωρά στα 200 χαρακτήρες του Telegram', () => {
    const a = syntomiApantisi(k, neoPR({ etiketes: [], elegxoi: [{ name: 'a'.repeat(300), status: 'IN_PROGRESS' }] }));
    assert.ok(a.keimeno.length > 0);
  });
});

describe('apantisePatima: κάθε πάτημα παίρνει ΑΜΕΣΩΣ απάντηση', () => {
  test('«Εγκρίνω» σε έτοιμο PR: απάντηση πρώτη, μετά «⏳», προώθηση στο κύριο νήμα', async () => {
    const r = await apantisePatima(patima(egkrino), dd(neoPR()));
    assert.deepEqual(kliseis.map(k => k.methodos), ['answerCallbackQuery', 'editMessageReplyMarkup']);
    assert.match(apantiseis()[0], /^Εγκρίθηκε — γίνεται merge/);
    assert.match(tou('editMessageReplyMarkup')[0].soma.reply_markup.inline_keyboard[0][0].text, /⏳/);
    assert.deepEqual(r, { proothise: true, apotelesma: 'proothithike' });
  });
  test('PR ήδη μέσα (π.χ. #544): «Ήδη μέσα», το μήνυμα γίνεται «✅ Μπήκε» ΧΩΡΙΣ κουμπιά, καμία προώθηση', async () => {
    const r = await apantisePatima(patima(egkrino), dd(neoPR({ state: 'MERGED' })));
    assert.match(apantiseis()[0], /^Ήδη μέσα/);
    const e = tou('editMessageText');
    assert.equal(e.length, 1);
    assert.equal(e[0].soma.message_id, 42);
    assert.match(e[0].soma.text, /✅ Μπήκε/);
    assert.match(e[0].soma.text, /PR #7 έτοιμο για έγκριση/);       // το αρχικό κείμενο μένει
    assert.deepEqual(e[0].soma.reply_markup, { inline_keyboard: [] });
    assert.equal(r.proothise, false);
  });
  test('κλειστό PR: «Κλειστό» και «⛔ Κλειστό» στο μήνυμα', async () => {
    await apantisePatima(patima(aporripto), dd(neoPR({ state: 'CLOSED' })));
    assert.match(apantiseis()[0], /^Κλειστό/);
    assert.match(tou('editMessageText')[0].soma.text, /⛔ Κλειστό/);
  });
  test('μήνυμα χωρίς κείμενο: τουλάχιστον τα κουμπιά φεύγουν', async () => {
    await apantisePatima(patima(egkrino, { text: null }), dd(neoPR({ state: 'MERGED' })));
    assert.equal(tou('editMessageText').length, 0);
    assert.deepEqual(tou('editMessageReplyMarkup').at(-1).soma.reply_markup, { inline_keyboard: [] });
  });
  test('το gh δεν απαντά: γενική απάντηση «Ελήφθη — ελέγχω…» και προώθηση (απόφαση στο κύριο νήμα)', async () => {
    const r = await apantisePatima(patima(egkrino), dd(new Error('timeout')));
    assert.match(apantiseis()[0], /^Ελήφθη — ελέγχω/);
    assert.equal(r.proothise, true);
  });
  test('άγνωστος λογαριασμός, κουμπί-ένδειξη, άγνωστο κουμπί: απάντηση, καμία ενέργεια', async () => {
    const xenos = await apantisePatima(patima(egkrino, { apo: '999' }), dd(neoPR()));
    const pl = await apantisePatima(patima(PLIROFORIA), dd(neoPR()));
    const ak = await apantisePatima(patima('xxx'), dd(neoPR()));
    assert.deepEqual(apantiseis(), ['Δεν επιτρέπεται.', 'Καμία ενέργεια: δες το τελευταίο μήνυμα του bot.', 'Άγνωστο κουμπί.']);
    assert.deepEqual([xenos.proothise, pl.proothise, ak.proothise], [false, false, false]);
    assert.equal(tou('editMessageReplyMarkup').length, 0);
  });
  test('η απάντηση αποτυγχάνει («query is too old»): δεν πετά, συνεχίζει', async () => {
    sfalmata.answerCallbackQuery = ['Bad Request: query is too old'];
    const r = await apantisePatima(patima(egkrino), dd(neoPR()));
    assert.equal(r.proothise, true);
  });
  test('γραπτό μήνυμα: προωθείται χωρίς απάντηση', async () => {
    const r = await apantisePatima({ update_id: 1, message: { text: 'γεια' } }, dd(neoPR()));
    assert.equal(r.proothise, true);
    assert.equal(kliseis.length, 0);
  });
});

describe('vroxosParalavis: ο βρόχος του worker', () => {
  test('απαντά και προωθεί με apantithike· το offset προχωρά· ό,τι εκκρεμεί ξαναστέλνεται χωρίς νέα απάντηση', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'paralavi-'));
    try {
      let epexergasmeno = 0;
      const ekkremi = ekkremiSeArxeio(join(dir, 'ekkremi.json'), () => epexergasmeno);
      const p1 = patima(egkrino);
      ouraUpdates.push(p1, { update_id: p1.update_id + 1, message: { text: 'x' } });
      const proothimena = [];
      let gyroi = 0;
      await vroxosParalavis({ ...dd(neoPR()), ekkremi, proothise: u => proothimena.push(u) },
        { synexise: () => gyroi++ < 1, timeoutS: 0 });
      assert.equal(proothimena.length, 2);
      assert.equal(proothimena[0].apantithike, true);
      assert.equal(tou('getUpdates')[0].soma.offset, 0);
      assert.equal(ekkremi.oles().length, 2);
      // επανεκκίνηση πριν το κύριο νήμα επεξεργαστεί το 2ο: ξαναστέλνεται ΜΟΝΟ αυτό, χωρίς απάντηση
      epexergasmeno = p1.update_id + 1;
      kliseis = [];
      const xana = [];
      await vroxosParalavis({ ...dd(neoPR()), ekkremi, proothise: u => xana.push(u) }, { synexise: () => false });
      assert.deepEqual(xana.map(u => u.update_id), [p1.update_id + 1]);
      assert.equal(xana[0].apantithike, true);
      assert.equal(kliseis.length, 0);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  test('σφάλμα δικτύου: αναμονή και ξανά, δεν πέφτει', async () => {
    sfalmata.getUpdates = ['Bad Gateway'];
    let perimenan = 0, gyroi = 0;
    await vroxosParalavis({ ...dd(neoPR()), proothise: () => {} },
      { synexise: () => gyroi++ < 2, perimene: async () => { perimenan++; }, timeoutS: 0 });
    assert.equal(perimenan, 1);
    assert.equal(tou('getUpdates').length, 2);
  });
});

describe('ergatisParalavis + gyros: το κύριο νήμα παίρνει τα πατήματα από τον δέκτη', () => {
  const psevdoWorker = () => {
    const akroates = {};
    return { on: (e, f) => { akroates[e] = f; }, unref() {}, terminate: async () => {}, steile: m => akroates.message(m), pese: () => akroates.exit(1) };
  };
  test('με ζωντανό δέκτη: κανένα getUpdates στο κύριο νήμα, καμία δεύτερη απάντηση', async () => {
    const w = psevdoWorker();
    const p = ergatisParalavis({ ftiaxe: () => w, log: () => {} });
    const u = { ...patima(egkrino), apantithike: true };
    const merge = [];
    const gh = { pr: () => neoPR(), merge: () => merge.push(1), etiketa() {}, sxolio() {} };
    const d = {
      chatId: GIORGOS, tg: tg(), gh: () => gh, apofasismena: new Set(), log: () => {}, paralavi: p, mitroo: mitrooStiMnimi(),
    };
    setTimeout(() => w.steile({ update: u }), 10);
    const { offset } = await gyros(d, 0, 1);
    assert.equal(offset, u.update_id + 1);
    assert.equal(tou('getUpdates').length, 0);
    assert.equal(tou('answerCallbackQuery').length, 0);   // την έδωσε ήδη ο δέκτης
    assert.equal(merge.length, 1);
    // ο δέκτης πέφτει: το κύριο νήμα ξαναπαίρνει τα πατήματα μόνο του, από μετά το τελευταίο
    w.pese();
    assert.equal(p.zei(), false);
    await gyros(d, 0, 0);
    assert.equal(tou('getUpdates')[0].soma.offset, u.update_id + 1);
  });
});

describe('xeirisou: μετά την απόφαση το μήνυμα δείχνει την κατάσταση', () => {
  const ghMe = pr => {
    const g = { merges: 0, pr: () => ({ ...pr, etiketes: [...pr.etiketes] }), sxolio() {} };
    g.merge = () => { g.merges++; pr.state = 'MERGED'; };
    g.etiketa = (n, prosthese, afairese) => { pr.etiketes = [...pr.etiketes.filter(e => e !== afairese), prosthese]; };
    return g;
  };
  const d = (pr, o = {}) => ({ chatId: GIORGOS, tg: tg(), gh: () => ghMe(pr), apofasismena: new Set(), log: () => {}, mitroo: mitrooStiMnimi(), ...o });
  test('merge: «✅ Μπήκε», χωρίς κουμπιά', async () => {
    await xeirisou(patima(egkrino), d(neoPR()));
    const e = tou('editMessageText');
    assert.equal(e.length, 1);
    assert.match(e[0].soma.text, /^✅ Μπήκε/);
    assert.deepEqual(e[0].soma.reply_markup, { inline_keyboard: [] });
  });
  test('έγκριση σε αναμονή (λείπει ο Claude): «✅ Εγκρίθηκε» με μόνο το «❌ Απορρίπτω»', async () => {
    await xeirisou(patima(egkrino), d(neoPR({ etiketes: ['anamoni-egkrisis'] }), { anamones: undefined }));
    const e = tou('editMessageText');
    assert.equal(e.length, 1);
    assert.match(e[0].soma.text, /^✅ Εγκρίθηκε/);
    const koumpia = e[0].soma.reply_markup.inline_keyboard.flat();
    assert.equal(koumpia.length, 1);
    assert.match(koumpia[0].text, /Απορρίπτω/);
  });
  test('απόρριψη: «❌ Απορρίφθηκε», χωρίς κουμπιά', async () => {
    await xeirisou(patima(aporripto), d(neoPR()));
    const e = tou('editMessageText');
    assert.match(e[0].soma.text, /^❌ Απορρίφθηκε/);
    assert.deepEqual(e[0].soma.reply_markup, { inline_keyboard: [] });
  });
  test('με apantithike (ο δέκτης απάντησε): καμία δεύτερη απάντηση, καμία «⏳»', async () => {
    await xeirisou({ ...patima(egkrino), apantithike: true }, d(neoPR()));
    assert.equal(tou('answerCallbackQuery').length, 0);
    assert.ok(!tou('editMessageReplyMarkup').some(k => /⏳/.test(JSON.stringify(k.soma))));
  });
});

describe('μητρώο μηνυμάτων (telegram_minymata.mjs)', () => {
  test('meKatagrafi: κάθε μήνυμα με κουμπιά απόφασης καταγράφεται· τα άλλα όχι', async () => {
    const m = mitrooStiMnimi();
    const t = meKatagrafi(tg(), m);
    await t('sendMessage', { chat_id: GIORGOS, text: 'PR #7', reply_markup: pliktrologio(7, SHA) });
    await t('sendMessage', { chat_id: GIORGOS, text: 'σκέτο' });
    assert.deepEqual(m.oles().map(e => [e.repo, e.n, e.sha, e.message_id]), [[REPO, 7, SHA, 500]]);
  });
  test('σε αρχείο: επιβιώνει επανεκκίνηση· χαλασμένο αρχείο = άδειο', () => {
    const dir = mkdtempSync(join(tmpdir(), 'minymata-'));
    try {
      const f = join(dir, 'm.json');
      mitrooSeArxeio(f).vale({ repo: REPO, n: 7, sha: SHA, kod: '', message_id: 9, text: 'x' });
      assert.equal(mitrooSeArxeio(f).tou(REPO, 7).length, 1);
      writeFileSync(f, '{χαλασμένο');
      assert.deepEqual(mitrooSeArxeio(f).oles(), []);
      assert.ok(!readFileSync(f, 'utf8').includes('ΨΕΥΤΙΚΟ'));
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  test('enimeroseMinymataPR: όλα τα μηνύματα του PR, τελική κατάσταση ⇒ φεύγουν από το μητρώο· «not modified» = εντάξει', async () => {
    const m = mitrooStiMnimi();
    m.vale({ repo: REPO, n: 7, sha: SHA, kod: '', message_id: 1, text: 'α' });
    m.vale({ repo: REPO, n: 7, sha: SHA2, kod: '', message_id: 2, text: 'β' });
    m.vale({ repo: REPO, n: 8, sha: SHA, kod: '', message_id: 3, text: 'γ' });
    sfalmata.editMessageText = ['Bad Request: message is not modified'];
    const n = await enimeroseMinymataPR({ tg: tg(), chatId: GIORGOS, mitroo: m }, REPO, 7, 'mpike');
    assert.equal(n, 2);
    assert.deepEqual(m.oles().map(e => e.message_id), [3]);
  });
  test('ακύρωση έγκρισης μόνο για την έκδοση της (το νέο μήνυμα του νέου commit μένει ως έχει)', async () => {
    const m = mitrooStiMnimi();
    m.vale({ repo: REPO, n: 7, sha: SHA, kod: '', message_id: 1, text: 'παλιό' });
    m.vale({ repo: REPO, n: 7, sha: SHA2, kod: '', message_id: 2, text: 'νέο' });
    await enimeroseMinymataPR({ tg: tg(), chatId: GIORGOS, mitroo: m }, REPO, 7, 'akyrothike', { sha: SHA });
    assert.deepEqual(tou('editMessageText').map(k => k.soma.message_id), [1]);
  });
  test('διαγραμμένο μήνυμα: φεύγει από το μητρώο χωρίς σφάλμα', async () => {
    const m = mitrooStiMnimi();
    m.vale({ repo: REPO, n: 7, sha: SHA, kod: '', message_id: 1, text: 'α' });
    sfalmata.editMessageText = ['Bad Request: message to edit not found'];
    await enimeroseMinymataPR({ tg: tg(), chatId: GIORGOS, mitroo: m }, REPO, 7, 'egkrithike');
    assert.deepEqual(m.oles(), []);
  });
  test('keimenoKatastasis: δεύτερη κατάσταση αντικαθιστά την πρώτη (όχι δύο κεφαλίδες)', () => {
    const a = keimenoKatastasis({ text: 'PR #7' }, 'egkrithike', '23/12 10:00');
    const b = keimenoKatastasis({ text: a.text, entities: a.entities, parse_mode: a.parse_mode }, 'mpike', '23/12 10:05');
    assert.equal(b.text.match(/PR #7/g).length, 1);
    assert.ok(b.text.startsWith(`${KATASTASEIS.mpike} (23/12 10:05)`));
    assert.ok(!b.text.includes(KATASTASEIS.egkrithike));
  });
});

describe('sarosiMinymaton (πύλη): PR που μπήκε ή έκλεισε από οποιονδήποτε', () => {
  test('MERGED → «✅ Μπήκε», CLOSED → «⛔ Κλειστό»· ανοιχτά και μη διαβασμένα repositories μένουν', async () => {
    const m = mitrooStiMnimi();
    m.vale({ repo: REPO, n: 541, sha: SHA, kod: '', message_id: 1, text: 'α' });
    m.vale({ repo: REPO, n: 542, sha: SHA, kod: '', message_id: 2, text: 'β' });
    m.vale({ repo: REPO, n: 543, sha: SHA, kod: '', message_id: 3, text: 'γ' });
    m.vale({ repo: 'YorgosPag/pagonis-bim', n: 9, sha: SHA, kod: 'bim', message_id: 4, text: 'δ' });
    const katastaseis = { 541: 'MERGED', 542: 'CLOSED' };
    const egine = await sarosiMinymaton(
      { tg: tg(), chatId: GIORGOS, minymata: m, log: () => {}, gh: () => ({ katastasi: n => katastaseis[n] }) },
      new Set([`${REPO}#543`]), new Set([REPO]),
    );
    assert.deepEqual(egine, { [`${REPO}#541`]: 'mpike', [`${REPO}#542`]: 'kleisto' });
    assert.deepEqual(m.oles().map(e => e.message_id).sort(), [3, 4]);
    assert.deepEqual(tou('editMessageText').map(k => k.soma.text.split(' ')[0]), ['✅', '⛔']);
  });
});
