// ADR-0016: ειδοποίηση όταν εγκεκριμένο εισιτήριο μένει ώρα χωρίς ανάθεση. Ψεύτικο gh, κανένα δίκτυο.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { SIMANSI_EROTISIS } from '../erotiseis_loridon.mjs';
import { enimeroseMitroo } from '../mitroo_ergasion.mjs';
import { ORIO_XORIS_ANATHESI_MS as ORA, PLITHOS_STO_MINYMA, SIMANSI_OURAS, elegxeOura, ftiaxeErotisi, mnimiOurasSeArxeio } from '../oura_eidopoiisi.mjs';

const REPO = 'YorgosPag/pagonis-elegxoi';
const T0 = Date.parse('2026-12-26T10:00:00Z');
const eis = (number, extra = {}) => ({ repo: REPO, number, title: `εργασία ${number}`, labels: [{ name: 'egkekrimeni-doulia' }], ...extra });
function skini() {
  let m = {};
  const neo = [], anoixtes = [];
  return {
    neo, anoixtes,
    d: tora => ({ tora, mnimi: { diavase: () => structuredClone(m), grapse: x => { m = structuredClone(x); } },
      gh: { anoixtes: async () => anoixtes, neo: async (titlos, soma) => { neo.push({ titlos, soma }); anoixtes.push({ body: soma }); return { number: 900 + neo.length }; } } }),
  };
}

test('πριν από μία ώρα τίποτα· μετά μία ερώτηση, και ποτέ δεύτερη για τα ίδια', async () => {
  const s = skini(), x = { eisitiria: [eis(1), eis(2)], prs: [] };
  assert.equal(await elegxeOura(x, s.d(T0)), null);
  assert.equal(await elegxeOura(x, s.d(T0 + ORA - 1)), null);
  assert.equal(await elegxeOura(x, s.d(T0 + ORA)), 901);
  s.anoixtes.length = 0;   // ο συντονιστής απάντησε και έκλεισε
  assert.equal(await elegxeOura(x, s.d(T0 + 5 * ORA)), null);
  assert.equal(s.neo.length, 1);
  assert.match(s.neo[0].titlos, /: 2$/);
  assert.match(s.neo[0].soma, SIMANSI_EROTISIS);
  assert.match(s.neo[0].soma, /`elegxoi#1` εργασία 1/);
});

test('όσα έχει κάποιος δεν αναφέρονται· όποιο ξαναμείνει ελεύθερο μετρά από την αρχή', async () => {
  const s = skini(), prs = [{ repo: REPO, number: 50, title: 'x', body: 'Closes #1' }];
  await elegxeOura({ eisitiria: [eis(1)], prs: [] }, s.d(T0));
  assert.equal(await elegxeOura({ eisitiria: [eis(1), eis(3, { labels: [] })], prs }, s.d(T0 + ORA)), null);
  assert.equal(await elegxeOura({ eisitiria: [eis(1)], prs: [] }, s.d(T0 + ORA + 1)), null);
  assert.equal(await elegxeOura({ eisitiria: [eis(1)], prs: [] }, s.d(T0 + 2 * ORA + 1)), 901);
});

test('όσο μένει ανοιχτή ερώτηση δεν ανοίγει δεύτερη· τα νέα λέγονται μόλις κλείσει', async () => {
  const s = skini();
  s.anoixtes.push({ body: `x\n${SIMANSI_OURAS}` });
  await elegxeOura({ eisitiria: [eis(1)], prs: [] }, s.d(T0));
  assert.equal(await elegxeOura({ eisitiria: [eis(1)], prs: [] }, s.d(T0 + ORA)), null);
  s.anoixtes.length = 0;
  assert.equal(await elegxeOura({ eisitiria: [eis(1)], prs: [] }, s.d(T0 + ORA + 1)), 901);
});

test('αν αποτύχει το GitHub, το εισιτήριο ξαναδοκιμάζεται στον επόμενο γύρο', async () => {
  const s = skini(), x = { eisitiria: [eis(1)], prs: [] };
  await elegxeOura(x, s.d(T0));
  const d = s.d(T0 + ORA);
  d.gh = { ...d.gh, neo: async () => { throw new Error('δίκτυο'); } };
  await assert.rejects(elegxeOura(x, d), /δίκτυο/);
  assert.equal(await elegxeOura(x, s.d(T0 + ORA + 1)), 901);
});

test('το κείμενο κόβεται στο όριο και δεν ειδοποιεί κανέναν', () => {
  const { soma } = ftiaxeErotisi(Array.from({ length: PLITHOS_STO_MINYMA + 3 }, (_, k) => eis(k + 1, { title: '@kapoios <!-- x -->' })));
  assert.match(soma, /και άλλα 3 /);
  assert.doesNotMatch(soma, /@kapoios|<!-- x/);
});

test('η μνήμη επιζεί σε αρχείο· χαλασμένο αρχείο = κενή μνήμη', () => {
  const f = mkdtempSync(join(tmpdir(), 'oura-'));
  try {
    const a = join(f, 'm.json'), m = mnimiOurasSeArxeio(a);
    assert.deepEqual(m.diavase(), {});
    m.grapse({ a: { apo: 1 } });
    assert.deepEqual(mnimiOurasSeArxeio(a).diavase(), { a: { apo: 1 } });
    writeFileSync(a, '{χαλ');
    assert.deepEqual(m.diavase(), {});
  } finally { rmSync(f, { recursive: true, force: true }); }
});

test('σφάλμα της ειδοποίησης δεν σταματά το μητρώο, και παίρνει τα ίδια δεδομένα χωρίς δεύτερη ανάγνωση', async () => {
  const klisis = [], log = [];
  let pire;
  const trexe = async (_c, args) => {
    klisis.push(args.slice(0, 2).join(' '));
    const t = { totalCount: 0 };
    if (args[0] === 'api') return { status: 0, stdout: JSON.stringify({ data: { repository: { ia: t, ik: t, pa: t, pm: t, pk: t } } }) };
    return { status: 0, stdout: args[1] === 'list' ? '[]' : 'https://github.com/x/y/issues/1' };
  };
  const horis = await enimeroseMitroo({ trexe });
  const plithos = klisis.length;
  const me = await enimeroseMitroo({ trexe, log: m => log.push(m), oura: async x => { pire = x; throw new Error('μπαμ'); } });
  assert.equal(horis.ok && me.ok, true);
  assert.equal(klisis.length, 2 * plithos);
  assert.deepEqual(Object.keys(pire).sort(), ['eisitiria', 'plithi', 'prs']);
  assert.ok(log.includes('ουρά: μπαμ'));
});
