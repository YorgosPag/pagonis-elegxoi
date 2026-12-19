// ΡΟΗ-04: αυτόματη επανεκκίνηση μετά το όριο χρήσης. Ψεύτικο ρολόι, ψεύτικος φάκελος, ψεύτικο claude· καμία αληθινή κλήση.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import {
  ANOXI_ANANEOSIS_MS, DOKIMI_XORIS_ORA_MS, apofasiSynexeias, entoliSynexeias, kleidomaMnimis, minymataLoridon, mnimiLoridon, oraAnaneosis,
  orioApoSfalma, synexeiaOriou,
} from '../lorides.mjs';

const T0 = new Date(2026, 11, 18, 19, 0, 0).getTime();   // 19:00 τοπική
const ORIO = { session_id: 's-1', cwd: 'C:\\pagonis-elegxoi', apo: new Date(T0).toISOString(), ananeosi: new Date(T0 + 3600_000).toISOString() };
const fakelos = () => mkdtempSync(join(tmpdir(), 'orio-'));

describe('ώρα ανανέωσης από το μήνυμα', () => {
  test('«resets 9pm» ⇒ η επόμενη 21:00 τοπική· «resets 6:30 AM» ⇒ αύριο 06:30', () => {
    assert.equal(new Date(oraAnaneosis("You've hit your limit · resets 9pm (Europe/Athens)", T0)).getHours(), 21);
    const a = new Date(oraAnaneosis('resets at 6:30 AM', T0));
    assert.deepEqual([a.getDate(), a.getHours(), a.getMinutes()], [19, 6, 30]);
    assert.equal(new Date(oraAnaneosis('resets 7pm', T0)).getDate(), 19, 'ίδια ώρα ήδη πέρασε ⇒ αύριο');
  });
  test('ISO και retry-after', () => {
    assert.equal(oraAnaneosis('επανάληψη στις 2026-12-18T21:00:00Z'), '2026-12-18T21:00:00.000Z');
    assert.equal(oraAnaneosis('retry-after: 120', T0), new Date(T0 + 120_000).toISOString());
  });
  test('χωρίς ώρα ⇒ null', () => { assert.equal(oraAnaneosis('rate limited', T0), null); assert.equal(oraAnaneosis('', T0), null); });
});

describe('orioApoSfalma (hook StopFailure)', () => {
  test('rate_limit ⇒ session, cwd, ώρα', () => {
    const o = orioApoSfalma({ error: 'rate_limit', session_id: 'abc', cwd: 'C:\\x', error_details: 'resets 9pm' }, T0);
    assert.equal(o.session_id, 'abc'); assert.equal(o.cwd, 'C:\\x'); assert.equal(new Date(o.ananeosi).getHours(), 21);
  });
  test('rate_limit χωρίς ώρα ⇒ ananeosi null· άλλο σφάλμα ⇒ null (σημερινή συμπεριφορά)', () => {
    assert.equal(orioApoSfalma({ error: 'rate_limit', session_id: 'a', cwd: 'c' }, T0).ananeosi, null);
    for (const e of ['server_error', 'authentication_failed', '']) assert.equal(orioApoSfalma({ error: e, session_id: 'a' }, T0), null);
  });
});

describe('apofasiSynexeias', () => {
  const tora = d => T0 + d;
  test('πριν την ώρα + 2′ ⇒ όχι ακόμη· μετά ⇒ τώρα', () => {
    assert.equal(apofasiSynexeias({ orio: ORIO, tora: tora(3600_000 + ANOXI_ANANEOSIS_MS - 1) }), 'oxi-akoma');
    assert.equal(apofasiSynexeias({ orio: ORIO, tora: tora(3600_000 + ANOXI_ANANEOSIS_MS) }), 'tora');
  });
  test('χωρίς ώρα ανανέωσης: δοκιμή ανά 30′ από την τελευταία', () => {
    const o = { ...ORIO, ananeosi: null };
    assert.equal(apofasiSynexeias({ orio: o, tora: tora(DOKIMI_XORIS_ORA_MS - 1) }), 'oxi-akoma');
    assert.equal(apofasiSynexeias({ orio: o, tora: tora(DOKIMI_XORIS_ORA_MS) }), 'tora');
    const d = { ...o, dokimi: new Date(tora(DOKIMI_XORIS_ORA_MS)).toISOString() };
    assert.equal(apofasiSynexeias({ orio: d, tora: tora(DOKIMI_XORIS_ORA_MS + 60_000) }), 'oxi-akoma');
  });
  test('με γνωστή ώρα ανανέωσης: μετά από δοκιμή ξανά όχι πριν από 30′ (όχι ανά 10′ επ\' αόριστον)', () => {
    const d = new Date(tora(3600_000 + ANOXI_ANANEOSIS_MS)).toISOString();
    const o = { ...ORIO, dokimi: d };
    assert.equal(apofasiSynexeias({ orio: o, tora: tora(3600_000 + ANOXI_ANANEOSIS_MS + 10 * 60_000) }), 'oxi-akoma');
    assert.equal(apofasiSynexeias({ orio: o, tora: tora(3600_000 + ANOXI_ANANEOSIS_MS + DOKIMI_XORIS_ORA_MS) }), 'tora');
  });
  test('παύση, κλείδωμα, χωρίς όριο ή χωρίς session', () => {
    const late = tora(24 * 3600_000);
    assert.equal(apofasiSynexeias({ orio: ORIO, pausi: true, tora: late }), 'pausi');
    assert.equal(apofasiSynexeias({ orio: ORIO, kleidomeno: true, tora: late }), 'kleidomeno');
    assert.equal(apofasiSynexeias({ orio: undefined, tora: late }), 'kanena');
    assert.equal(apofasiSynexeias({ orio: { ...ORIO, session_id: null }, tora: late }), 'kanena');
  });
});

describe('synexeiaOriou', () => {
  const trexeKlisi = () => { const kliseis = []; return { kliseis, trexe: (e, o, opt) => { kliseis.push({ e, o, opt }); return { status: 0 }; } }; };
  const ap = { log: () => {} };
  test('την ώρα της ανανέωσης τρέχει ΜΙΑ φορά claude -p --resume στο cwd της λωρίδας· το κλείδωμα φεύγει', () => {
    const f = fakelos(), m = mnimiLoridon(f), k = kleidomaMnimis(f), { kliseis, trexe } = trexeKlisi();
    m.grapse('Β', { lorida: 'Β', katastasi: 'orio', orio: ORIO });
    const tora = T0 + 3600_000 + ANOXI_ANANEOSIS_MS;
    assert.equal(synexeiaOriou('Β', { m, kleidoma: k, trexe, tora, ...ap }), 'trexe');
    assert.equal(kliseis.length, 1);
    const { e, o, opt } = kliseis[0];
    assert.match(e, /claude/); assert.deepEqual(o.slice(0, 1), ['-p']);
    assert.ok(o.includes('--resume') && o[o.indexOf('--resume') + 1] === 's-1');
    assert.match(o[1], /lorides\.mjs pr Β/);
    assert.equal(opt.cwd, ORIO.cwd); assert.equal(opt.shell, false);
    assert.equal(k.kleidomeno('Β', tora), false);
    // η δοκιμή καταγράφηκε: αν δεν ξεκίνησε, η επόμενη (ακόμη «τώρα» από την ώρα) δεν ξανατρέχει αμέσως όταν δεν υπάρχει ώρα
    assert.ok(m.diavase('Β').orio.dokimi);
  });
  test('ENOENT (δεν βρέθηκε το claude) ⇒ καθαρό μήνυμα στο log και το κλείδωμα φεύγει', () => {
    const f = fakelos(), m = mnimiLoridon(f), k = kleidomaMnimis(f), mhnymata = [];
    m.grapse('Β', { lorida: 'Β', katastasi: 'orio', orio: ORIO });
    const tora = T0 + 3600_000 + ANOXI_ANANEOSIS_MS;
    const trexe = () => ({ status: null, error: Object.assign(new Error('spawn claude ENOENT'), { code: 'ENOENT' }) });
    assert.equal(synexeiaOriou('Β', { m, kleidoma: k, trexe, tora, log: s => mhnymata.push(s) }), 'trexe');
    assert.ok(mhnymata.some(s => /δεν βρέθηκε το claude/.test(s) && /PAGONIS_CLAUDE/.test(s)), mhnymata.join(' | '));
    assert.ok(!mhnymata.some(s => /η συνέχεια τελείωσε/.test(s)));
    assert.equal(k.kleidomeno('Β', tora), false);
  });
  test('κλειδωμένο ή σε παύση ⇒ δεν τρέχει τίποτα· χωρίς όριο ⇒ τίποτα', () => {
    const f = fakelos(), m = mnimiLoridon(f), k = kleidomaMnimis(f), { kliseis, trexe } = trexeKlisi();
    const tora = T0 + 24 * 3600_000;
    assert.equal(synexeiaOriou('Β', { m, kleidoma: k, trexe, tora, ...ap }), 'kanena');
    m.grapse('Β', { lorida: 'Β', katastasi: 'orio', orio: ORIO });
    k.kleidose('Β', tora - 1000);
    assert.equal(synexeiaOriou('Β', { m, kleidoma: k, trexe, tora, ...ap }), 'kleidomeno');
    k.xekleidose('Β'); m.valePausi('Β', true);
    assert.equal(synexeiaOriou('Β', { m, kleidoma: k, trexe, tora, ...ap }), 'pausi');
    assert.equal(kliseis.length, 0);
  });
  test('παλιό (κολλημένο) κλείδωμα λήγει', () => {
    const k = kleidomaMnimis(fakelos());
    k.kleidose('Α', T0);
    assert.equal(k.kleidomeno('Α', T0 + 60_000), true);
    assert.equal(k.kleidomeno('Α', T0 + 4 * 3600_000), false);
  });
  test('η εντολή: στη λωρίδα Α η δική της εντολή pr', () => {
    assert.match(entoliSynexeias('Α', ORIO).orismata[1], /lorides\.mjs pr Α/);
  });
});

describe('Telegram (Φάση 3)', () => {
  const s = { katastasi: 'orio', ora: new Date(T0).toISOString(), grammi: '', orio: ORIO };
  test('παύση για όριο: ένα μήνυμα με την ώρα· καμία «σιωπή» ώρες μετά· συνέχεια: ένα μήνυμα', () => {
    const eid = new Map();
    const m1 = minymataLoridon([{ L: 'Β', s }], eid, T0 + 3 * 3600_000);
    assert.equal(m1.length, 1); assert.match(m1[0], /⏸️ Λωρίδα Β σταμάτησε: όριο χρήσης, συνεχίζει μόνη της ~\d\d:\d\d/);
    assert.deepEqual(minymataLoridon([{ L: 'Β', s }], eid, T0 + 4 * 3600_000), [], 'ένα μήνυμα ανά γεγονός');
    const m2 = minymataLoridon([{ L: 'Β', s: { katastasi: 'douleyei', ora: new Date(T0 + 5 * 3600_000).toISOString(), grammi: '' } }], eid, T0 + 5 * 3600_000);
    assert.deepEqual(m2, ['▶️ Λωρίδα Β συνέχισε μετά το όριο χρήσης']);
  });
});
