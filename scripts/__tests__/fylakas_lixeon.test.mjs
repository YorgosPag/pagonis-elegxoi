// BOT-ΦΟΡΤΟΣ-01: μία ειδοποίηση όταν οι κλήσεις του bot λήγουν για πάνω από 5′, μία όταν συνέλθει· κανονική προτεραιότητα στις εργασίες.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fylakasLixeon, metraLixeis } from '../fylakas_lixeon.mjs';
import { trexeAsync } from '../gh_async.mjs';
import { ergatisPylis } from '../pyli_g.mjs';

const LEPTO = 60_000;
function stisimo(parametroi = {}) {
  const s = { ora: 0, minymata: [], kato: false, log: [] };
  s.f = fylakasLixeon({
    tora: () => s.ora, log: m => s.log.push(m),
    steile: async t => { if (s.kato) throw new Error('χωρίς δίκτυο'); s.minymata.push(t); }, ...parametroi,
  });
  s.sta = async (lepto, lixi) => { s.ora = lepto * LEPTO; await s.f.pes(lixi); };
  return s;
}

describe('φύλακας λήξεων', () => {
  test('έως 5′ σιωπή, πάνω από 5′ ένα μήνυμα όσο κι αν κρατήσει, μία φορά «συνήλθε»', async () => {
    const s = stisimo();
    for (const l of [0, 1, 3, 5]) await s.sta(l, true);
    assert.equal(s.minymata.length, 0);
    for (const l of [6, 7, 15, 40]) await s.sta(l, true);
    assert.equal(s.minymata.length, 1);
    assert.match(s.minymata[0], /λήγουν εδώ και 6′ \(5 στη σειρά\)/);
    await s.sta(41, false); await s.sta(42, false);
    assert.equal(s.minymata.length, 2);
    assert.match(s.minymata[1], /συνήλθε/);
    await s.sta(50, true); await s.sta(56, true);   // νέο επεισόδιο ⇒ νέο μήνυμα
    assert.equal(s.minymata.length, 3);
  });
  test('μία κλήση που περνά μηδενίζει τον χρόνο, χωρίς μήνυμα', async () => {
    const s = stisimo();
    for (const [l, x] of [[0, true], [4, true], [5, false], [6, true], [10, true]]) await s.sta(l, x);
    assert.deepEqual(s.minymata, []);
  });
  test('μήνυμα που δεν έφυγε ξαναδοκιμάζεται, και το pes δεν πετά', async () => {
    const s = stisimo();
    s.kato = true;
    await s.sta(0, true); await s.sta(6, true);
    s.kato = false;
    await s.sta(7, true); await s.sta(8, true);
    assert.equal(s.minymata.length, 1);
    s.kato = true; await s.sta(9, false);
    s.kato = false; await s.sta(10, false); await s.sta(11, false);
    assert.equal(s.minymata.length, 2);
  });
  test('δύο νήματα μαζί, όσο στέλνεται το πρώτο ⇒ ένα μήνυμα', async () => {
    const s = stisimo();
    await s.sta(0, true);
    s.ora = 6 * LEPTO;
    await Promise.all([s.f.pes(true), s.f.pes(true)]);
    assert.equal(s.minymata.length, 1);
  });
  test('αναστολή 8 ωρών ανάμεσα σε δύο λήξεις ⇒ κανένα μήνυμα· αν οι λήξεις συνεχιστούν, ο χρόνος μετρά από το ξύπνημα', async () => {
    const s = stisimo(), xypnima = 8 * 60;
    await s.sta(0, true); await s.sta(xypnima, true); await s.sta(xypnima + 4, true);
    assert.deepEqual(s.minymata, []);
    await s.sta(xypnima + 6, true);
    assert.equal(s.minymata.length, 1);
    assert.match(s.minymata[0], /εδώ και 6′ \(3 στη σειρά\)/);
  });
  test('αναστολή αφού ειδοποίησε: όχι δεύτερο μήνυμα λήξεων, και το «συνήλθε» έρχεται', async () => {
    const s = stisimo();
    for (const l of [0, 3, 6, 500, 503, 507]) await s.sta(l, true);
    assert.equal(s.minymata.length, 1);
    await s.sta(508, false);
    assert.equal(s.minymata.length, 2);
  });
  test('παράμετροι: ελάχιστο πλήθος λήξεων και κενό αναστολής', async () => {
    const s = stisimo({ elaxistes: 3 });
    await s.sta(0, true); await s.sta(6, true);
    assert.equal(s.minymata.length, 0, 'πέρασαν 5′, αλλά με δύο λήξεις');
    await s.sta(7, true);
    assert.equal(s.minymata.length, 1);
    const k = stisimo({ keno: 5 * LEPTO });
    await k.sta(0, true); await k.sta(6, true);
    assert.equal(k.minymata.length, 0);
  });
});

test('metraLixeis: πραγματική λήξη, σύγχρονα και ασύγχρονα· κωδικός λάθους = έτρεξε· πρόγραμμα που λείπει = τίποτα', async () => {
  const ipan = [];
  const [syg, asyg] = [spawnSync, trexeAsync].map(t => metraLixeis(t, x => ipan.push(x)));
  const N = process.execPath, KOLLA = ['-e', 'setTimeout(() => {}, 60000)'];
  assert.equal(syg(N, KOLLA, { timeout: 300 }).status, null);
  assert.equal((await asyg(N, KOLLA, { timeout: 300 })).status, null);
  assert.equal(syg(N, ['-e', 'process.exit(3)'], {}).status, 3);
  assert.equal((await asyg(N, ['-e', 'console.log(1)'])).stdout, '1\n');
  syg('den-yparxei-923', []); await asyg('den-yparxei-923', []);
  assert.deepEqual(ipan, [true, true, false, false]);
});

test('οι λήξεις των workers φτάνουν στον φύλακα του κύριου νήματος', () => {
  const w = new EventEmitter(), ipan = [], log = [];
  ergatisPylis({ ftiaxe: () => w, log: m => log.push(m), pesLixi: x => ipan.push(x) });
  for (const m of [{ log: 'α' }, { lixi: true }, { lixi: false }, null]) w.emit('message', m);
  assert.deepEqual([ipan, log], [[true, false], ['α']]);
});

const keimeno = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('καμία κλήση gh του bot έξω από τον φύλακα', () => {
  const bot = keimeno('egkriseis_telegram.mjs').split('async function trexe()')[1];
  for (const k of ['ghCli(repo, metrimeno(', 'ghErotiseis(undefined, metrimeno(', 'enimeroseMitroo({ trexe: metrimeno(', 'ghPylis(repo, metrimeno(', 'ghThemata(undefined, metrimeno(']) {
    assert.ok(bot.includes(k), k);
  }
  assert.equal(bot.split('pesLixi: lixeis.pes').length - 1, 2);
  assert.match(keimeno('pyli_g_ergatis.mjs'), /ghPylis\(repo, trexe\)/);
  assert.match(keimeno('gefyra_thematon_ergatis.mjs'), /ghThemata\(undefined, trexe\)/);
});

test('οι δύο εργασίες του Task Scheduler εγκαθίστανται με κανονική προτεραιότητα (4 έως 6)', () => {
  const kodikas = f => keimeno(f).split(/\r?\n/).filter(g => !/^\s*#/.test(g)).join('\n');
  const bot = kodikas('egkatastasi_egkriseon.ps1'), anev = kodikas('egkatastasi.ps1');
  assert.match(bot, /New-ScheduledTaskSettingsSet[^\n]*`\n[^\n]*`\n\s*-Priority [4-6]\b/);
  assert.ok(bot.indexOf('--stamata') > 0 && bot.indexOf('--stamata') < bot.indexOf('\nStart-ScheduledTask'), 'σταματά το παλιό πριν ξεκινήσει το νέο');
  assert.match(anev, /New-ScheduledTaskSettingsSet[^\n]* -Priority [4-6]\b/);
  assert.match(anev, /Register-ScheduledTask[^\n]*'Anevasma elegxon'[^\n]*`\n[^\n]*-Settings \$rythmiseis -Principal \$xrisis/);
  assert.doesNotMatch(anev, /Set-ScheduledTask|schtasks/, 'το Set-ScheduledTask σε εργασία του schtasks απέτυχε στο γραφείο (UserId)');
});

test('η εγκατάσταση του bot περιμένει να κλείσει το παλιό πριν το ξεκινήσει, και μετά την κλειδαριά του νέου', () => {
  const bot = keimeno('egkatastasi_egkriseon.ps1').replace(/\r/g, '');
  const seira = ['--stamata\n', "-eq 'Running'", '\nStart-ScheduledTask', 'while (-not (Test-Path $kl)', 'if (Test-Path $kl)'].map(k => bot.indexOf(k));
  assert.ok(seira.every((x, i) => x > 0 && (i === 0 || x > seira[i - 1])), `σειρά: ${seira}`);
});
