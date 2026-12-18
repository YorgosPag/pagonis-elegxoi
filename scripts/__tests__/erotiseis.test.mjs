// ΕΡΩΤ-01: ερωτήσεις λωρίδων προς τον Claude-συντονιστή. Ψεύτικο GitHub, ψεύτικο Telegram, ψεύτικο ρολόι· καμία αληθινή κλήση.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import {
  ETIKETA_EROTISIS, ORIO_APANTISIS_MS, SIMANSI_MINYMATOS, apantisiGiorgou, apoArxeio, elegxeErotiseis, ghErotiseis, grammi,
  katastasi, minymaTelegram, simansiErotisis,
} from '../erotiseis_loridon.mjs';
import { xeirisou } from '../egkriseis_telegram.mjs';

const ARXI = Date.parse('2026-12-18T10:00:00Z');
const erotisi = (n = 7, lorida = 'Α', pote = '2026-12-18T10:00:00Z') => ({
  number: n, title: `[Λωρίδα ${lorida}] Άδεια του three.js;`, html_url: `https://github.com/x/issues/${n}`, created_at: pote,
  body: `${simansiErotisis(lorida)}\nΜπορούμε να χρησιμοποιήσουμε το three.js (MIT);`, labels: [{ name: ETIKETA_EROTISIS }],
});
const sx = (body, pote = '2026-12-18T11:00:00Z', assoc = 'OWNER', url = 'https://x/c1') =>
  ({ body, created_at: pote, author_association: assoc, html_url: url });

describe('katastasi', () => {
  test('χωρίς σχόλια, πρόσφατη ⇒ ΑΝΑΜΟΝΗ χωρίς Telegram', () => {
    const k = katastasi(erotisi(), [], ARXI + 60_000);
    assert.deepEqual([k.eidos, k.telegram, k.lorida], ['ANAMONI', null, 'Α']);
    assert.equal(grammi(k), 'ΑΝΑΜΟΝΗ #7');
  });
  test('απάντηση του συντονιστή ⇒ ΑΠΑΝΤΗΣΗ με το κείμενο, χωρίς τη σήμανση', () => {
    const k = katastasi(erotisi(), [sx('<!-- apantisi eidos=syntonistis -->\nΝαι, η MIT επιτρέπεται.', undefined, 'OWNER', 'https://x/c9')]);
    assert.equal(grammi(k), 'ΑΠΑΝΤΗΣΗ #7 από=syntonistis σχόλιο=https://x/c9\nΝαι, η MIT επιτρέπεται.');
  });
  test('σήμανση από μη μέλος ή όχι στην πρώτη γραμμή αγνοείται', () => {
    assert.equal(katastasi(erotisi(), [sx('<!-- apantisi eidos=syntonistis -->\nναι', undefined, 'NONE')]).eidos, 'ANAMONI');
    assert.equal(katastasi(erotisi(), [sx('κείμενο\n<!-- apantisi eidos=syntonistis -->')]).eidos, 'ANAMONI');
  });
  test('pros-giorgo ⇒ ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ και Telegram μία φορά', () => {
    const pros = sx('<!-- pros-giorgo -->\nΚοστίζει 20€ τον μήνα. Προτείνω όχι.');
    const k = katastasi(erotisi(), [pros]);
    assert.deepEqual([k.eidos, k.telegram, k.keimeno], ['GIORGOS', 'syntonistis', 'Κοστίζει 20€ τον μήνα. Προτείνω όχι.']);
    assert.equal(grammi(k), 'ΑΝΑΜΟΝΗ ΓΙΩΡΓΟΥ #7');
    const meta = katastasi(erotisi(), [pros, sx('<!-- telegram-erotisi aitia=syntonistis -->\nΣτάλθηκε', '2026-12-18T11:05:00Z')]);
    assert.equal(meta.telegram, null);
  });
  test('νέο pros-giorgo μετά από παλιό ίχνος Telegram ⇒ νέο μήνυμα', () => {
    const s = [sx('<!-- pros-giorgo -->\nα', '2026-12-18T11:00:00Z'), sx('<!-- telegram-erotisi aitia=syntonistis -->', '2026-12-18T11:05:00Z'),
      sx('<!-- pros-giorgo -->\nβ (διευκρίνιση)', '2026-12-18T12:00:00Z')];
    assert.equal(katastasi(erotisi(), s).telegram, 'syntonistis');
  });
  test('η απάντηση του Γιώργου μετρά πάνω από το pros-giorgo', () => {
    const s = [sx('<!-- pros-giorgo -->\nα'), sx('<!-- apantisi eidos=giorgos -->\nΌχι.', '2026-12-18T12:00:00Z')];
    const k = katastasi(erotisi(), s);
    assert.deepEqual([k.eidos, k.apo, k.keimeno], ['APANTISI', 'giorgos', 'Όχι.']);
  });
  test('πάνω από 3 ώρες χωρίς απάντηση ⇒ Telegram «orio», μία φορά', () => {
    assert.equal(katastasi(erotisi(), [], ARXI + ORIO_APANTISIS_MS - 1).telegram, null);
    assert.equal(katastasi(erotisi(), [], ARXI + ORIO_APANTISIS_MS + 1).telegram, 'orio');
    assert.equal(katastasi(erotisi(), [sx('<!-- telegram-erotisi aitia=orio -->')], ARXI + ORIO_APANTISIS_MS + 1).telegram, null);
  });
});

describe('minymaTelegram', () => {
  test('το bot ξαναβρίσκει τον αριθμό από το δικό του μήνυμα', () => {
    const e = erotisi(42, 'Β');
    const t = minymaTelegram(e, katastasi(e, [sx('<!-- pros-giorgo -->\nΑπλή ερώτηση;')]));
    assert.equal(SIMANSI_MINYMATOS.exec(t)?.[1], '42');
    assert.match(t, /Απλή ερώτηση;/);
    assert.match(t, /Απάντηση/);
  });
  test('στο «orio» στέλνει την ίδια την ερώτηση της λωρίδας, χωρίς τη σήμανση', () => {
    const e = erotisi();
    const t = minymaTelegram(e, katastasi(e, [], ARXI + ORIO_APANTISIS_MS + 1));
    assert.match(t, /three\.js \(MIT\)/);
    assert.doesNotMatch(t, /<!--/);
  });
});

function pseytikoGh(erotiseis, sxolia = {}) {
  const grammena = [], kleista = [];
  return {
    grammena, kleista,
    anoixtes: () => erotiseis,
    erotisi: n => erotiseis.find(e => e.number === n) || (() => { throw new Error('404'); })(),
    sxolia: n => sxolia[n] || [],
    sxolio: (n, body) => { grammena.push({ n, body }); },
    kleise: n => { kleista.push(n); },
  };
}

describe('elegxeErotiseis (bot)', () => {
  test('στέλνει μόνο όπου χρειάζεται, ΠΡΩΤΑ Telegram και μετά ίχνος', async () => {
    const seira = [];
    const gh = pseytikoGh([erotisi(1), erotisi(2)], { 1: [sx('<!-- pros-giorgo -->\nΚόστος;')] });
    const sxolio = gh.sxolio;
    gh.sxolio = (n, b) => { seira.push('ixnos'); sxolio(n, b); };
    const r = await elegxeErotiseis({ gh, steile: async () => { seira.push('telegram'); }, log: () => {}, tora: () => ARXI + 60_000 });
    assert.deepEqual(r, ['telegram-syntonistis', 'tipota']);
    assert.deepEqual(seira, ['telegram', 'ixnos']);
    assert.match(gh.grammena[0].body, /^<!-- telegram-erotisi aitia=syntonistis -->/);
  });
  test('Telegram που αποτυγχάνει ⇒ κανένα ίχνος (θα ξαναδοκιμάσει), οι άλλες συνεχίζουν', async () => {
    const gh = pseytikoGh([erotisi(1), erotisi(2)], { 1: [sx('<!-- pros-giorgo -->\nα')], 2: [sx('<!-- pros-giorgo -->\nβ')] });
    let fores = 0;
    const r = await elegxeErotiseis({ gh, steile: async () => { if (!fores++) throw new Error('δίκτυο'); }, log: () => {} });
    assert.deepEqual(r, ['sfalma', 'telegram-syntonistis']);
    assert.deepEqual(gh.grammena.map(g => g.n), [2]);
  });
  test('σφάλμα στη λίστα ⇒ «sfalma», δεν πετά', async () => {
    const r = await elegxeErotiseis({ gh: { anoixtes: () => { throw new Error('gh'); } }, steile: async () => {}, log: () => {} });
    assert.deepEqual(r, ['sfalma']);
  });
});

describe('apantisiGiorgou (bot)', () => {
  const CHAT = '555';
  const reply = (text, n = 7, { apo = CHAT, bot = true } = {}) => ({
    message_id: 10, chat: { id: Number(CHAT) }, from: { id: Number(apo) }, text,
    reply_to_message: { from: { is_bot: bot }, text: `❓ Ερώτηση λωρίδας Α · #${n}\nτίτλος` },
  });
  const d = gh => {
    const stalthikan = [];
    return { stalthikan, chatId: CHAT, gh, log: () => {}, tg: async (m, b) => { stalthikan.push(b.text); } };
  };
  test('γράφει την απάντηση με σήμανση, κλείνει και επιβεβαιώνει', async () => {
    const gh = pseytikoGh([erotisi(7)]);
    const dd = d(gh);
    assert.equal(await apantisiGiorgou(reply('  Ναι, προχώρα.  '), dd), 'apantithike');
    assert.deepEqual(gh.grammena, [{ n: 7, body: '<!-- apantisi eidos=giorgos -->\nΝαι, προχώρα.' }]);
    assert.deepEqual(gh.kleista, [7]);
    assert.match(dd.stalthikan[0], /^✅/);
  });
  test('όχι απάντηση σε μήνυμα ερώτησης του bot ⇒ null (το χειρίζεται ό,τι υπήρχε)', async () => {
    const gh = pseytikoGh([erotisi(7)]);
    assert.equal(await apantisiGiorgou({ chat: { id: 555 }, from: { id: 555 }, text: '/start' }, d(gh)), null);
    assert.equal(await apantisiGiorgou(reply('ναι', 7, { bot: false }), d(gh)), null);
    assert.equal(await apantisiGiorgou(reply('ναι', 7, { apo: '999' }), d(gh)), null);   // άλλος λογαριασμός
    assert.equal(gh.grammena.length, 0);
  });
  test('εισιτήριο που δεν είναι ερώτηση λωρίδας ⇒ τίποτα δεν γράφεται, μήνυμα ❌', async () => {
    const gh = pseytikoGh([{ ...erotisi(7), labels: [] }]);
    const dd = d(gh);
    assert.equal(await apantisiGiorgou(reply('ναι'), dd), 'sfalma');
    assert.equal(gh.grammena.length, 0);
    assert.match(dd.stalthikan[0], /^❌/);
  });
  test('κενό κείμενο (π.χ. φωνητικό) ⇒ ζητά κείμενο', async () => {
    const gh = pseytikoGh([erotisi(7)]);
    assert.equal(await apantisiGiorgou(reply(''), d(gh)), 'keni');
    assert.equal(gh.grammena.length, 0);
  });
  test('μέσα από το xeirisou του bot', async () => {
    const gh = pseytikoGh([erotisi(7)]);
    const dd = { ...d(gh), erotiseis: gh, apofasismena: new Set() };
    assert.equal(await xeirisou({ message: reply('ναι') }, dd), 'erotisi-apantithike');
    assert.equal(await xeirisou({ message: { chat: { id: 555 }, from: { id: 555 }, text: 'γεια' } }, dd), 'minima');
  });
});

describe('apoArxeio (λωρίδα)', () => {
  test('1η γραμμή τίτλος, τα υπόλοιπα με σήμανση', () => {
    const e = apoArxeio('\n# Άδεια three.js\r\nΕπιλογές: α / β\n', 'Α');
    assert.deepEqual(e, { titlos: '[Λωρίδα Α] Άδεια three.js', soma: '<!-- erotisi-loridas lorida=Α -->\nΕπιλογές: α / β' });
    assert.equal(apoArxeio('μόνο τίτλος', 'Α'), null);
    assert.equal(apoArxeio('', 'Β'), null);
  });
});

describe('ghErotiseis', () => {
  test('μόνο REST με όριο χρόνου· τα PR δεν μετρούν ως ερωτήσεις· κείμενο μόνο με -f', () => {
    const kliseis = [];
    const trexe = (cmd, args, opts) => {
      kliseis.push({ cmd, args, opts });
      return { status: 0, stdout: JSON.stringify([{ number: 1 }, { number: 2, pull_request: {} }]) };
    };
    const gh = ghErotiseis('YorgosPag/pagonis-elegxoi', trexe);
    assert.deepEqual(gh.anoixtes().map(i => i.number), [1]);
    gh.sxolio(3, '@αρχείο');
    assert.ok(kliseis.every(k => k.cmd === 'gh' && k.args[0] === 'api' && k.opts.timeout > 0));
    assert.ok(kliseis[1].args.includes('body=@αρχείο'));
    assert.ok(!kliseis[1].args.includes('-F'));
  });
});

test('AGENTS.md περιγράφει τη ροή ΕΡΩΤ-01', () => {
  const a = readFileSync(join(import.meta.dirname, '..', '..', 'AGENTS.md'), 'utf8');
  assert.match(a, /ΕΡΩΤ-01/);
  assert.match(a, /erotiseis_loridon\.mjs neo/);
});
