// #126: ειδοποιήσεις ανεβάσματος και στο bot «Έλεγχοι Παγώνης» των συνεργατών (ψεύτικο tg, ποτέ πραγματικό Telegram).
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { minymaAnakampsis, minymaApotyxias, minymaEpityxias } from '../eidopoiiseis_anevasmatos.mjs';
import {
  ARXEIO_KLEIDIOU, ARXEIO_RYTHMISEON, diavaseRythmisiSynergaton, giaSynergates, steileMinymataAnevasmatos, tgSynergaton,
} from '../telegram_synergaton.mjs';

const SCRIPTS = join(import.meta.dirname, '..');
const EPITYXIA = minymaEpityxias({ rec: { v: '45.12', ms: Date.parse('2026-12-20T10:00:00Z') }, ergo: 'dokimi' });
const APOTYXIA = minymaApotyxias('network timeout');
const ANAKAMPSI = minymaAnakampsis();
// μηνύματα που ΔΕΝ είναι ανεβάσματος: εγκρίσεις / PR / λωρίδες / ασυμφωνία έκδοσης
const ALLA = [
  '✅ Εγκρίθηκε το PR #126 (merge).', '❌ Απορρίφθηκε το PR #12', 'Νέο PR #130: Τι άλλαξε …',
  '⏳ Η λωρίδα Β σταμάτησε', 'Ερώτηση λωρίδας Α: …', '[dokimi] ασυμφωνία έκδοσης', '', null,
];

const pseytiko = ({ apotygxanei = false } = {}) => {
  const lista = [];
  const tg = async t => { if (apotygxanei) throw new Error('Forbidden: bot was blocked'); lista.push(t); };
  return { tg, lista };
};

describe('#126: ποια μηνύματα πάνε στους συνεργάτες', () => {
  test('μόνο τα τρία μηνύματα ανεβάσματος', () => {
    for (const t of [EPITYXIA, APOTYXIA, ANAKAMPSI, `${ANAKAMPSI}\n${EPITYXIA}`]) assert.ok(giaSynergates(t), t);
    for (const t of ALLA) assert.equal(giaSynergates(t), false, String(t));
  });
  test('το bot εγκρίσεων και κάθε άλλο script ΔΕΝ εισάγουν το bot των συνεργατών (μόνο το sygxronismos.mjs)', () => {
    const xristes = readdirSync(SCRIPTS).filter(f => /\.mjs$/.test(f) && f !== 'telegram_synergaton.mjs')
      .filter(f => readFileSync(join(SCRIPTS, f), 'utf8').includes('telegram_synergaton'));
    assert.deepEqual(xristes, ['sygxronismos.mjs']);
  });
});

describe('#126: αποστολή με ψεύτικο tg', () => {
  test('χωρίς ρύθμιση: όλα μόνο στον Γιώργο, όπως πριν', async () => {
    const g = pseytiko(); const log = [];
    await steileMinymataAnevasmatos([EPITYXIA, ...ALLA.slice(0, 3)], { tg: g.tg, tgSyn: null, log: m => log.push(m) });
    assert.deepEqual(g.lista, [EPITYXIA, ...ALLA.slice(0, 3)]);
    assert.deepEqual(log, []);
  });
  test('με ρύθμιση: ο Γιώργος παίρνει όλα, οι συνεργάτες ΜΟΝΟ τα ανεβάσματος', async () => {
    const g = pseytiko(); const s = pseytiko(); const log = [];
    const ola = [ALLA[0], APOTYXIA, ALLA[2], ANAKAMPSI, EPITYXIA, ALLA[5]];
    await steileMinymataAnevasmatos(ola, { tg: g.tg, tgSyn: s.tg, log: m => log.push(m) });
    assert.deepEqual(g.lista, ola);
    assert.deepEqual(s.lista, [APOTYXIA, ANAKAMPSI, EPITYXIA]);
    assert.deepEqual(log, []);
  });
  test('αποτυχία των συνεργατών: ο Γιώργος τα παίρνει όλα, ΜΙΑ γραμμή στο log', async () => {
    const g = pseytiko(); const s = pseytiko({ apotygxanei: true }); const log = [];
    await steileMinymataAnevasmatos([APOTYXIA, ANAKAMPSI, EPITYXIA], { tg: g.tg, tgSyn: s.tg, log: m => log.push(m) });
    assert.equal(g.lista.length, 3);
    assert.equal(log.length, 1);
    assert.match(log[0], /^⚠ Telegram συνεργατών: Forbidden: bot was blocked \(το ανέβασμα και το μήνυμα στον Γιώργο δεν επηρεάστηκαν\)$/);
  });
  test('αποτυχία του Γιώργου δεν εμποδίζει τους συνεργάτες', async () => {
    const g = pseytiko({ apotygxanei: true }); const s = pseytiko(); const log = [];
    await steileMinymataAnevasmatos([EPITYXIA], { tg: g.tg, tgSyn: s.tg, log: m => log.push(m) });
    assert.deepEqual(s.lista, [EPITYXIA]);
    assert.equal(log.length, 1);
    assert.match(log[0], /^⚠ Telegram: /);
  });
});

describe('#126: ρύθμιση εκτός Git (ψεύτικο DPAPI, ψεύτικο fetch)', () => {
  const me = async fn => {
    const F = mkdtempSync(join(tmpdir(), 'synergates-'));
    try { return await fn(F); } finally { rmSync(F, { recursive: true, force: true }); }
  };
  const kleidi = () => 'PSEYTIKO';

  test('κανένα αρχείο ⇒ null (σιωπηλά μόνο ο Γιώργος)', () => me(F => {
    assert.equal(diavaseRythmisiSynergaton({ fakelos: F, diavaseKleidi: () => assert.fail('δεν διαβάζεται κλειδί') }), null);
    assert.equal(tgSynergaton({ fakelos: F, diavaseKleidi: kleidi }), null);
  }));
  test('μισή ή χαλασμένη ρύθμιση ⇒ σαφές σφάλμα (το sygxronismos το γράφει σε μία γραμμή)', () => me(F => {
    writeFileSync(join(F, ARXEIO_KLEIDIOU), 'x');
    assert.throws(() => diavaseRythmisiSynergaton({ fakelos: F, diavaseKleidi: kleidi }), /λείπει το synergates_telegram\.json/);
    writeFileSync(join(F, ARXEIO_RYTHMISEON), '{');
    assert.throws(() => diavaseRythmisiSynergaton({ fakelos: F, diavaseKleidi: kleidi }), /δεν διαβάζεται/);
    writeFileSync(join(F, ARXEIO_RYTHMISEON), '{"chat_id":"abc"}');
    assert.throws(() => diavaseRythmisiSynergaton({ fakelos: F, diavaseKleidi: kleidi }), /λείπει το chat id/);
    rmSync(join(F, ARXEIO_KLEIDIOU));
    assert.throws(() => diavaseRythmisiSynergaton({ fakelos: F, diavaseKleidi: kleidi }), /λείπει το synergates_telegram\.xml/);
  }));
  test('πλήρης ρύθμιση (chat id ομάδας, αρνητικό) ⇒ sendMessage στο σωστό chat, ΧΩΡΙΣ γραμμή έκδοσης', () => me(async F => {
    writeFileSync(join(F, ARXEIO_KLEIDIOU), 'x');
    writeFileSync(join(F, ARXEIO_RYTHMISEON), JSON.stringify({ chat_id: -1001234567890 }));
    const kliseis = [];
    const orig = globalThis.fetch;
    globalThis.fetch = async (url, o) => { kliseis.push({ url, soma: JSON.parse(o.body) }); return { json: async () => ({ ok: true, result: {} }) }; };
    try {
      const tg = tgSynergaton({ fakelos: F, diavaseKleidi: kleidi, vasi: 'http://pseytiko' });
      await tg(EPITYXIA);
    } finally { globalThis.fetch = orig; }
    assert.equal(kliseis.length, 1);
    assert.equal(kliseis[0].url, 'http://pseytiko/botPSEYTIKO/sendMessage');
    assert.deepEqual(kliseis[0].soma, { chat_id: '-1001234567890', text: EPITYXIA, disable_web_page_preview: true });
  }));
});
