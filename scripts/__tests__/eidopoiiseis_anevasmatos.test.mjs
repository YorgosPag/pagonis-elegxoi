// ΑΝΕΒ-03 (#85): γραμμή έκδοσης σε κάθε μήνυμα του bot + ειδοποιήσεις ανεβάσματος (καθαρές συναρτήσεις, ψεύτικο tg).
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { telegram } from '../egkriseis_koina.mjs';
import {
  XANA_SFALMA_MS, allagesApoEkdosi, arithmosEkdosis, diavaseGrammiEkdosis, eggrafiEkdosis, grammiEkdosis, grapseEpityxia,
  grapseSfalma, minymaApotyxias, minymaEpityxias, onomaEkdosis, steileXorisKindyno, svise,
} from '../eidopoiiseis_anevasmatos.mjs';

const MS = Date.parse('2026-12-19T10:05:00Z');   // 12:05 ώρα Ελλάδας
const EKD = [{ v: '45.12.0', t: '19/12/2026 12:00', tags: ['Σελίδα'], s: 'Νέο κουμπί. Διόρθωση ζουμ; Τρίτη αλλαγή' }, { v: '45.11.0', s: 'παλιά' }];
const K = { selida_ekdosi: { v: '45.12', ms: MS, hash: 'abcdef0123456789' } };

describe('γραμμή έκδοσης', () => {
  test('έκδοση + ώρα· «επόμενη» μόνο όταν υπάρχει', () => {
    assert.equal(grammiEkdosis({ k: K, ekdoseis: EKD }), 'Σελίδα: έκδοση 45.12 (ανέβηκε 19/12 12:05)');
    assert.equal(arithmosEkdosis('45.7.0'), '45.7');
    assert.equal(arithmosEkdosis('κάτι'), null);
  });
  test('νεότερη έκδοση στο ΕΚΔΟΣΕΙΣ και/ή ανοιχτό PR', () => {
    const nea = [{ v: '45.13.0' }, ...EKD];
    assert.match(grammiEkdosis({ k: K, ekdoseis: nea, anoixtaPR: [79] }), /· επόμενη: 45\.13 \(PR #79, περιμένει έγκριση\)$/);
    assert.match(grammiEkdosis({ k: K, ekdoseis: nea }), /· επόμενη: 45\.13$/);
    assert.match(grammiEkdosis({ k: K, ekdoseis: EKD, anoixtaPR: [79] }), /· επόμενη: PR #79 \(περιμένει έγκριση\)$/);
  });
  test('χωρίς αριθμό έκδοσης: ημερομηνία + 8 χαρακτήρες αποτυπώματος', () => {
    const k = { selida_ekdosi: eggrafiEkdosis([], 'abcdef0123456789', MS) };
    assert.equal(onomaEkdosis(k.selida_ekdosi), '19/12 abcdef01');
    assert.match(grammiEkdosis({ k }), /^Σελίδα: έκδοση 19\/12 abcdef01 \(ανέβηκε 19\/12 12:05\)$/);
  });
  test('κατάσταση που δεν διαβάζεται → καμία γραμμή', () => {
    for (const k of [undefined, {}, { selida_ekdosi: 'x' }, { selida_ekdosi: { v: '1.1' } }]) assert.equal(grammiEkdosis({ k }), '');
  });
  test('διαβάζει κατάσταση + ΕΚΔΟΣΕΙΣ.json από δίσκο· χωρίς .katastasi (GitHub Actions) → ""', async () => {
    const R = mkdtempSync(join(tmpdir(), 'eidop-'));
    try {
      assert.equal(await diavaseGrammiEkdosis({ riza: R, anoixtaPR: async () => [] }), '');
      const F = join(R, 'ergo'); mkdirSync(F); mkdirSync(join(R, '.katastasi'));
      writeFileSync(join(F, 'ΕΚΔΟΣΕΙΣ.json'), JSON.stringify({ ekdoseis: [{ v: '45.13.0' }, { v: '45.12.0' }] }));
      writeFileSync(join(R, 'config.json'), JSON.stringify({ erga: { dokimi: { fakelos: F } } }));
      writeFileSync(join(R, '.katastasi', 'dokimi.json'), JSON.stringify(K));
      writeFileSync(join(R, '.katastasi', 'fakeloi.json'), '{}');
      assert.equal(await diavaseGrammiEkdosis({ riza: R, anoixtaPR: async () => [79] }),
        'Σελίδα: έκδοση 45.12 (ανέβηκε 19/12 12:05) · επόμενη: 45.13 (PR #79, περιμένει έγκριση)');
      assert.match(await diavaseGrammiEkdosis({ riza: R, anoixtaPR: async () => { throw new Error('gh'); } }), /επόμενη: 45\.13$/);
    } finally { rmSync(R, { recursive: true, force: true }); }
  });
});

describe('telegram(): η γραμμή μπαίνει σε κάθε sendMessage', () => {
  async function me(grammi, soma) {
    const apo = [];
    const orig = globalThis.fetch;
    globalThis.fetch = async (url, o) => { apo.push({ url, soma: JSON.parse(o.body) }); return { json: async () => ({ ok: true, result: {} }) }; };
    try { await telegram('K', 'http://x', grammi === undefined ? {} : { grammi })(...soma); } finally { globalThis.fetch = orig; }
    return apo[0].soma;
  }
  test('sendMessage παίρνει τη γραμμή· άλλες μέθοδοι όχι', async () => {
    assert.equal((await me(async () => 'ΓΡΑΜΜΗ', ['sendMessage', { text: 'γεια' }])).text, 'γεια\n\nΓΡΑΜΜΗ');
    assert.deepEqual(await me(async () => 'ΓΡΑΜΜΗ', ['answerCallbackQuery', { text: 'γεια' }]), { text: 'γεια' });
  });
  test('χωρίς grammi ή με σφάλμα/κενό: το μήνυμα φεύγει όπως ήταν', async () => {
    assert.equal((await me(undefined, ['sendMessage', { text: 'γεια' }])).text, 'γεια');
    assert.equal((await me(async () => { throw new Error('x'); }, ['sendMessage', { text: 'γεια' }])).text, 'γεια');
    assert.equal((await me(async () => '', ['sendMessage', { text: 'γεια' }])).text, 'γεια');
  });
});

describe('ειδοποιήσεις', () => {
  test('επιτυχία: έκδοση, ώρα, έως 5 αλλαγές, σύνδεσμος· μία φορά ανά αποτύπωμα', () => {
    const rec = eggrafiEkdosis(EKD, 'h1', MS);
    const m = minymaEpityxias({ rec, ergo: 'kolokytha', ekdoseis: EKD });
    assert.match(m, /^✅ Η σελίδα ανέβηκε: έκδοση 45\.12 \(19\/12 12:05\)\nΑλλαγές:\n• Νέο κουμπί\.\n• Διόρθωση ζουμ;\n• Τρίτη αλλαγή\nhttps:\/\/pagonis-elegxoi\.web\.app\/\?ergo=kolokytha$/);
    const k = {};
    assert.equal(grapseEpityxia(k, 'h1'), true);
    assert.equal(grapseEpityxia(k, 'h1'), false, 'χωρίς διπλή αποστολή');
    assert.equal(grapseEpityxia(k, 'h2'), true);
    const poles = { v: '45.12.0', s: Array.from({ length: 9 }, (_, i) => `αλλαγή ${i}`).join('\n') };
    assert.equal(allagesApoEkdosi([poles], { v: '45.12' }).length, 5);
    assert.deepEqual(allagesApoEkdosi(EKD, { v: '45.11' }), [], 'άλλη έκδοση: δεν μεταφέρονται ξένες σημειώσεις');
  });
  test('αποτυχία: ένα μήνυμα ανά σφάλμα, νέο σφάλμα = νέο, επανάληψη μετά από 6 ώρες = νέο, λύση = «λειτουργεί ξανά»', () => {
    const k = {};
    assert.equal(grapseSfalma(k, 'α', 1000), true);
    assert.equal(grapseSfalma(k, 'α', 1000 + 60_000), false);
    assert.equal(grapseSfalma(k, 'β', 1000 + 60_000), true);
    assert.equal(grapseSfalma(k, 'β', 1000 + 60_000 + XANA_SFALMA_MS - 1), false);
    assert.equal(grapseSfalma(k, 'β', 1000 + 60_000 + XANA_SFALMA_MS), true);
    assert.equal(svise(k), true);
    assert.equal(svise(k), false, 'χωρίς προηγούμενο μήνυμα αποτυχίας δεν υπάρχει «ξανά»');
    assert.match(minymaApotyxias('λείπει <κάτι>'), /^⚠ .*\nΑιτία: λείπει κάτι$/);
  });
  test('αποτυχία ή κόλλημα του Telegram δεν πετά σφάλμα', async () => {
    assert.deepEqual(await steileXorisKindyno(async () => { throw new Error('πέσαμε'); }, 'x'), { ok: false, lathos: 'πέσαμε' });
    const r = await steileXorisKindyno(() => new Promise(() => {}), 'x', 50);
    assert.equal(r.ok, false);
    assert.deepEqual(await steileXorisKindyno(async () => {}, 'x'), { ok: true });
  });
});
