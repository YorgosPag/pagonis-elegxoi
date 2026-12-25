// TG-ΤΑΧ-01: η γέφυρα θεμάτων σε δικό της νήμα και σε μικρές δόσεις. Μόνο ψεύτικοι πελάτες: καμία κλήση σε Firebase,
// GitHub ή Telegram.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Worker } from 'node:worker_threads';
import {
  ANAMONI_DOSIS_MS, ANAMONI_SFALMATOS_MS, DOSI_KLEISIMATOS, KATHE_KLEISIMO_MS, KATHE_THEMATA_MS, KLEISTO, dosiApoRythmiseis,
  fylakasSfalmatonGefyras, gyrosGefyras, gyrosMeFylaka, mnimiSeArxeio, mnimiStiMnimi, seiraKleisimatos, vasiFirebase, vroxosGefyras,
} from '../gefyra_thematon.mjs';
import { ergatisPylis } from '../pyli_g.mjs';

const guidN = i => `${String(i).padStart(8, '0')}-5d4a-4b6f-9a7e-0c1d2e3f4a5b`;
const ERGO = 'kolokytha';

/** M θέματα που έχουν ήδη issue (αριθμοί 1…M) και Telegram: ο γύρος κάνει μόνο έλεγχο κλεισίματος. */
function stisimo(M, { mnimi = mnimiStiMnimi(), tora = 100 * KATHE_KLEISIMO_MS } = {}) {
  const katastasi = {}, diavastikan = [], kleistikan = [];
  for (let i = 1; i <= M; i++) {
    katastasi[guidN(i)] = 'Ανοιχτό';
    if (!mnimi.pare(`${ERGO}/${guidN(i)}`)) mnimi.vale(`${ERGO}/${guidN(i)}`, { n: i, telegram: true, ar: i });
  }
  const r = {
    katastasi, diavastikan, kleistikan, tora,
    vasi: {
      lista: () => Object.keys(katastasi),
      thema: () => { throw new Error('δεν ζητείται: κανένα νέο θέμα'); },
      pedio(ergo, guid) {
        if (r.sfalmaMeta !== undefined && diavastikan.length >= r.sfalmaMeta) throw new Error('firebase database:get απέτυχε 3 φορές');
        diavastikan.push(Number(guid.slice(0, 8)));
        return katastasi[guid];
      },
      prosElegxo: () => { throw new Error('δεν ζητείται'); },
    },
    gh: { issues: () => [], kleista: () => new Map(), kleise(n) { kleistikan.push(n); }, anoixe() {} },
    mnimi,
  };
  r.d = () => ({ vasi: r.vasi, gh: r.gh, mnimi: r.mnimi, erga: [ERGO], steile: async () => {}, log: () => {}, tora: () => r.tora });
  return r;
}

test('δόση: το πολύ 10 αναγνώσεις ανά γύρο, πρώτα τα νεότερα issues, κυκλικά ως να ελεγχθούν όλα', async () => {
  assert.equal(DOSI_KLEISIMATOS, 10);
  const r = stisimo(25);
  await gyrosGefyras(r.d());
  assert.deepEqual(r.diavastikan, [25, 24, 23, 22, 21, 20, 19, 18, 17, 16]);
  r.tora += 60_000;
  await gyrosGefyras(r.d());
  assert.deepEqual(r.diavastikan.slice(10), [15, 14, 13, 12, 11, 10, 9, 8, 7, 6]);
  r.tora += 60_000;
  await gyrosGefyras(r.d());
  assert.deepEqual(r.diavastikan.slice(20), [5, 4, 3, 2, 1]);
  assert.equal(new Set(r.diavastikan).size, 25, 'κανένα θέμα δεν έμεινε πίσω');
  r.tora += 60_000;
  await gyrosGefyras(r.d());
  assert.equal(r.diavastikan.length, 25, 'κανένα θέμα δεν ξαναδιαβάζεται πριν περάσουν 5′ (όχι περισσότερες κλήσεις από πριν)');
  r.tora += KATHE_KLEISIMO_MS;
  await gyrosGefyras(r.d());
  assert.deepEqual(r.diavastikan.slice(25), [25, 24, 23, 22, 21, 20, 19, 18, 17, 16], 'ο κύκλος ξαναρχίζει από τα παλαιότερα ελεγμένα');
});

test('δόση: ως παράμετρος (gefyra_dosi 1–100), αλλιώς 10', async () => {
  assert.equal(dosiApoRythmiseis({ gefyra_dosi: 3 }), 3);
  for (const x of [{}, { gefyra_dosi: 0 }, { gefyra_dosi: 101 }, { gefyra_dosi: 'x' }, undefined]) assert.equal(dosiApoRythmiseis(x), DOSI_KLEISIMATOS);
  const r = stisimo(8);
  await gyrosGefyras({ ...r.d(), dosi: 3 });
  assert.deepEqual(r.diavastikan, [8, 7, 6]);
});

test('νέο θέμα πάει πρώτο στη σειρά· το «Κλειστό» της σελίδας κλείνει το issue μέσα στη δόση', async () => {
  const r = stisimo(30);
  await gyrosGefyras(r.d());   // 30…21
  r.mnimi.vale(`${ERGO}/${guidN(31)}`, { n: 31, telegram: true, ar: 31 });
  r.katastasi[guidN(31)] = KLEISTO;
  r.tora += 60_000;
  await gyrosGefyras(r.d());
  assert.equal(r.diavastikan[10], 31, 'ποτέ ελεγμένο ⇒ πρώτο');
  assert.deepEqual(r.kleistikan, [31]);
});

test('επανεκκίνηση στη μέση της δόσης: όσα ελέγχθηκαν δεν ξαναδιαβάζονται, συνεχίζει από τα υπόλοιπα', async () => {
  const f = mkdtempSync(join(tmpdir(), 'gefyra-nima-'));
  try {
    const arxeio = join(f, 'gefyra_thematon.json');
    const r = stisimo(12, { mnimi: mnimiSeArxeio(arxeio) });
    r.sfalmaMeta = 4;   // η 5η ανάγνωση σκάει: όπως διακοπή της διεργασίας στη μέση
    await assert.rejects(gyrosGefyras(r.d()), /firebase/);
    assert.deepEqual(r.diavastikan, [12, 11, 10, 9]);
    // «νέα διεργασία»: μνήμη ξανά από τον δίσκο
    const r2 = stisimo(12, { mnimi: mnimiSeArxeio(arxeio), tora: r.tora + 60_000 });
    await gyrosGefyras(r2.d());
    assert.deepEqual(r2.diavastikan, [7, 6, 5, 4, 3, 2, 1], 'πρώτα όσα δεν ελέγχθηκαν· το θέμα που απέτυχε (το 8) πάει στο τέλος');
    assert.equal(seiraKleisimatos(r2.mnimi, [ERGO], r2.tora).length, 0);
    assert.ok(JSON.parse(readFileSync(arxeio, 'utf8')).themata[`${ERGO}/${guidN(8)}`].elegxos > 0);
  } finally { rmSync(f, { recursive: true, force: true }); }
});

test('σφάλμα του firebase: ο γύρος με φύλακα δεν ρίχνει ποτέ, ξαναδοκιμάζει σε 10′ και ειδοποιεί μετά από N ίδια', async () => {
  const stalthikan = [], log = [];
  const fylakas = fylakasSfalmatonGefyras({ N: 2, steile: async t => { stalthikan.push(t); } });
  const fb = () => { throw Object.assign(new Error('Command failed'), { status: 1, stderr: 'Error: Failed to authenticate' }); };
  const vasi = vasiFirebase(fb, { epanalipsi: { prospatheies: 2, vasiMs: 1, megistoMs: 1 }, koimisou: async () => {} });
  const g = { gefyra: { vasi, gh: {}, mnimi: mnimiStiMnimi(), steile: async () => {}, log: () => {} }, erga: () => [ERGO], fylakas, log: m => log.push(m) };
  assert.equal(await gyrosMeFylaka(g), ANAMONI_SFALMATOS_MS);
  assert.equal(await gyrosMeFylaka(g), ANAMONI_SFALMATOS_MS);
  assert.equal(log.length, 2);
  assert.match(log[0], /^✗ γέφυρα θεμάτων: firebase database:get \/themata\/kolokytha απέτυχε 2 φορές/);
  assert.equal(stalthikan.length, 1, 'μία ειδοποίηση μετά από N ίδια σφάλματα');
  // config.json που δεν διαβάζεται: ούτε αυτό ρίχνει
  assert.equal(await gyrosMeFylaka({ ...g, erga: () => { throw new Error('ENOENT config.json'); } }), ANAMONI_SFALMATOS_MS);
});

test('επόμενος γύρος: σύντομα όσο μένουν θέματα της δόσης, αλλιώς σε 60″', async () => {
  const r = stisimo(15);
  const fylakas = { epitychia: async () => {}, sfalma: async () => {} };
  const g = { gefyra: r.d(), erga: () => [ERGO], fylakas, log: () => {} };
  assert.equal(await gyrosMeFylaka(g), ANAMONI_DOSIS_MS);
  assert.equal(await gyrosMeFylaka(g), KATHE_THEMATA_MS);
  assert.ok(ANAMONI_DOSIS_MS < KATHE_THEMATA_MS);
});

test('vroxosGefyras: ποτέ δύο γύροι μαζί', async () => {
  let trexoun = 0, megisto = 0, gyroi = 0;
  const r = stisimo(3);
  r.vasi.pedio = async () => { trexoun++; megisto = Math.max(megisto, trexoun); await new Promise(x => setTimeout(x, 5)); trexoun--; return 'Ανοιχτό'; };
  const g = { gefyra: r.d(), erga: () => [ERGO], fylakas: { epitychia: async () => {}, sfalma: async () => {} }, log: () => {} };
  await vroxosGefyras(g, { perimene: async () => { r.tora += KATHE_KLEISIMO_MS; }, synexise: () => gyroi++ < 3 });
  assert.equal(megisto, 1);
  assert.equal(gyroi, 4);
});

test('κολλημένη γέφυρα σε worker: το κύριο νήμα (εγκρίσεις, συγχρονισμός) δεν καθυστερεί', async () => {
  // ο worker μπλοκάρει όπως ένα spawnSync του firebase· το κύριο νήμα μετρά πόσο αργεί ένας χρονοδιακόπτης του
  const kodikas = "const { parentPort } = require('node:worker_threads'); parentPort.postMessage({ log: 'αρχή' });"
    + 'Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);';
  const log = [];
  const e = ergatisPylis({ ftiaxe: () => new Worker(kodikas, { eval: true }), log: m => log.push(m), onoma: 'γέφυρα θεμάτων' });
  try {
    await new Promise(r => setTimeout(r, 200));   // ο worker έχει ξεκινήσει και μπλοκάρει
    const arxi = Date.now();
    await new Promise(r => setTimeout(r, 50));
    assert.ok(Date.now() - arxi < 500, `το κύριο νήμα καθυστέρησε ${Date.now() - arxi} ms`);
    assert.equal(e.zei(), true, 'όσο ζει ο worker ο βρόχος δεν τρέχει γέφυρα');
  } finally { await e.stamata(); }
  assert.equal(e.zei(), false);
  assert.ok(!log.some(m => /τερμάτισε|έπεσε/.test(m)), 'το σταμάτημα δεν είναι σφάλμα');
});

test('worker που δεν ξεκινά: μήνυμα με το όνομα της γέφυρας, ο βρόχος την τρέχει μόνος του', () => {
  const log = [];
  const e = ergatisPylis({ ftiaxe: () => { throw new Error('όχι'); }, log: m => log.push(m), onoma: 'γέφυρα θεμάτων' });
  assert.equal(e.zei(), false);
  assert.match(log[0], /^✗ γέφυρα θεμάτων: ο worker δεν ξεκίνησε \(όχι\) — η γέφυρα θεμάτων τρέχει μέσα στον βρόχο$/);
});

test('gefyra_thematon_ergatis.mjs: έξω από worker δεν κάνει τίποτα· κλειδί μόνο από workerData· το bot τον συνδέει σωστά', async () => {
  await import('../gefyra_thematon_ergatis.mjs');
  const ergatis = readFileSync(new URL('../gefyra_thematon_ergatis.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(ergatis, /process\.argv|readFileSync|diavaseKleidi/);
  assert.match(ergatis, /const \{ kleidi, chatId, dosi, sfalmata \} = workerData;/);
  const bot = readFileSync(new URL('../egkriseis_telegram.mjs', import.meta.url), 'utf8');
  assert.match(bot, /new Worker\(new URL\('\.\/gefyra_thematon_ergatis\.mjs', import\.meta\.url\)/);
  assert.match(bot, /if \(!ergatisGef\.zei\(\) && Date\.now\(\) >= epomenoThematon\)/, 'μία γέφυρα τη φορά: ο βρόχος μόνο όταν δεν ζει ο worker');
  assert.match(bot, /ergatisGef\.stamata\(\)/, 'ο worker σταματά πριν φύγει η κλειδαριά');
  assert.match(bot, /mia \? \{ zei: \(\) => false, stamata: async \(\) => \{\} \} : ergatisPylis\(\{\s*ftiaxe: \(\) => new Worker\(new URL\('\.\/gefyra/);
});
