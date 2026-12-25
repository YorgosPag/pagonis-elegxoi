// BOT-ΕΠΑΝ-01: το bot ξαναξεκινά όταν αλλάξει ο κώδικας των scripts στον δίσκο, ΟΠΟΙΟΣ κι αν τον άλλαξε, και η γέφυρα
// θεμάτων ειδοποιεί μία φορά μετά από N ίδια σφάλματα. Συνθετικά δεδομένα σε %TEMP%· ποτέ το ζωντανό bot, ποτέ το Telegram.
//   node --test scripts/__tests__/bot_epanekkinisi.test.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, test } from 'node:test';
import { SFALMATA_PRIN_EIDOPOIISI, fylakasSfalmatonGefyras, sfalmataApoRythmiseis } from '../gefyra_thematon.mjs';
import { apotypomaKodika, fylakasKodika } from '../sygxronismos_fakelou.mjs';

describe('αποτύπωμα του κώδικα (scripts/*.mjs)', () => {
  let riza;
  beforeEach(() => {
    riza = mkdtempSync(join(tmpdir(), 'bot-epan-'));
    mkdirSync(join(riza, 'scripts', '__tests__'), { recursive: true });
    writeFileSync(join(riza, 'scripts', 'a.mjs'), 'export const a = 1;\n');
    writeFileSync(join(riza, 'scripts', 'rythmiseis.mjs'), "export const f = 'config.json';\n");
  });
  afterEach(() => rmSync(riza, { recursive: true, force: true }));

  test('αλλάζει με αλλαγή, προσθήκη ή διαγραφή .mjs· ΟΧΙ με τεστ ή άλλα αρχεία', () => {
    const a0 = apotypomaKodika(riza);
    assert.equal(apotypomaKodika(riza), a0, 'σταθερό χωρίς αλλαγή');
    writeFileSync(join(riza, 'scripts', '__tests__', 'x.test.mjs'), 'test');
    writeFileSync(join(riza, 'scripts', 'odigies.md'), 'κείμενο');
    writeFileSync(join(riza, 'AGENTS.md'), 'κείμενο');
    assert.equal(apotypomaKodika(riza), a0, 'τεστ, .md και αρχεία εκτός scripts δεν μετρούν');
    // το σενάριο: αλλάζει ΜΟΝΟ ένα βοηθητικό module που εισάγει το bot
    writeFileSync(join(riza, 'scripts', 'rythmiseis.mjs'), "export const f = 'config.local.json';\n");
    const a1 = apotypomaKodika(riza);
    assert.notEqual(a1, a0);
    writeFileSync(join(riza, 'scripts', 'neo.mjs'), '');
    const a2 = apotypomaKodika(riza);
    assert.notEqual(a2, a1, 'νέο module');
    unlinkSync(join(riza, 'scripts', 'neo.mjs'));
    assert.equal(apotypomaKodika(riza), a1, 'διαγραφή του νέου = πίσω στο a1');
  });

  test('ο φύλακας: επανεκκίνηση όταν ο φάκελος προωθήθηκε από ΑΛΛΗ διεργασία (το σενάριο του #488)', () => {
    const f = fylakasKodika({ apotypoma: () => apotypomaKodika(riza) });
    assert.equal(f.allaxe(), false);
    assert.equal(f.allaxe(), false);
    // «άλλη διεργασία» γράφει τον νέο κώδικα: ο συγχρονισμός του bot δεν έτρεξε ποτέ («allages» / «kleidaria»)
    writeFileSync(join(riza, 'scripts', 'rythmiseis.mjs'), "export const f = 'config.local.json';\n");
    assert.equal(f.allaxe(), false, 'πρώτη φορά: περιμένει να σταθεροποιηθεί (όχι πάνω σε μισό pull)');
    assert.equal(f.allaxe(), true, 'δεύτερη φορά με το ίδιο αποτύπωμα: επανεκκίνηση');
  });
});

describe('φύλακας κώδικα (συνθετικά αποτυπώματα)', () => {
  const seira = timi => { let i = 0; return () => timi[Math.min(i++, timi.length - 1)]; };

  test('αλλαγή που ακόμη αλλάζει (μισό pull) δεν ξαναξεκινά· μόνο το σταθερό νέο', () => {
    const f = fylakasKodika({ apotypoma: seira(['A', 'B', 'C', 'C']) });
    assert.deepEqual([f.allaxe(), f.allaxe(), f.allaxe()], [false, false, true]);
  });
  test('επιστροφή στον αρχικό κώδικα = καμία επανεκκίνηση', () => {
    const f = fylakasKodika({ apotypoma: seira(['A', 'B', 'A', 'A', 'A']) });
    assert.deepEqual([f.allaxe(), f.allaxe(), f.allaxe(), f.allaxe()], [false, false, false, false]);
  });
  test('φάκελος που δεν διαβάζεται = καμία επανεκκίνηση, κανένα σφάλμα', () => {
    let i = 0;
    const f = fylakasKodika({ apotypoma: () => { if (i++ === 0) return 'A'; throw new Error('EBUSY'); } });
    assert.equal(f.allaxe(), false);
  });
  test('stathera = 1: αμέσως', () => {
    const f = fylakasKodika({ apotypoma: seira(['A', 'B']), stathera: 1 });
    assert.equal(f.allaxe(), true);
  });
});

describe('ειδοποίηση για επαναλαμβανόμενο σφάλμα της γέφυρας', () => {
  const ENOENT = "ENOENT: no such file or directory, open 'C:\\pagonis-elegxoi\\config.json'";
  const neo = (N, apotygxanei = false) => {
    const stalthikan = [];
    const f = fylakasSfalmatonGefyras({
      N, log: () => {},
      steile: async t => { if (apotygxanei) throw new Error('Bad Gateway'); stalthikan.push(t); },
    });
    return { f, stalthikan };
  };

  test('N ίδια σφάλματα ⇒ ΜΙΑ ειδοποίηση· μετά σιωπή όσο μένει το ίδιο', async () => {
    const { f, stalthikan } = neo(3);
    for (let i = 0; i < 2; i++) await f.sfalma(ENOENT);
    assert.equal(stalthikan.length, 0);
    assert.equal(await f.sfalma(ENOENT), true);
    for (let i = 0; i < 5; i++) await f.sfalma(ENOENT);
    assert.equal(stalthikan.length, 1);
    assert.match(stalthikan[0], /3 φορές/);
    assert.match(stalthikan[0], /config\.json/);
  });

  test('άλλο σφάλμα ανάμεσα = νέα μέτρηση', async () => {
    const { f, stalthikan } = neo(3);
    await f.sfalma(ENOENT); await f.sfalma(ENOENT);
    await f.sfalma('firebase database:get απέτυχε:');
    await f.sfalma(ENOENT); await f.sfalma(ENOENT);
    assert.equal(stalthikan.length, 0);
    await f.sfalma(ENOENT);
    assert.equal(stalthikan.length, 1);
  });

  test('επιτυχία: μηδενίζει· «δουλεύει ξανά» μόνο αν είχε ειδοποιήσει', async () => {
    const { f, stalthikan } = neo(2);
    await f.sfalma(ENOENT); await f.epitychia();
    await f.sfalma(ENOENT);
    assert.equal(stalthikan.length, 0, 'η επιτυχία μηδένισε τη μέτρηση');
    await f.sfalma(ENOENT);
    assert.equal(stalthikan.length, 1);
    await f.epitychia();
    assert.equal(stalthikan.length, 2);
    assert.match(stalthikan[1], /δουλεύει ξανά/);
    await f.epitychia();
    assert.equal(stalthikan.length, 2, 'καμία δεύτερη «ξανά εντάξει»');
  });

  test('το Telegram δεν απάντησε ⇒ ξαναδοκιμάζει στο επόμενο ίδιο σφάλμα, χωρίς να πετά', async () => {
    const { f } = neo(1, true);
    assert.equal(await f.sfalma(ENOENT), false);
    assert.equal(await f.sfalma(ENOENT), false);
  });

  test('κανένα email στο μήνυμα', async () => {
    const { f, stalthikan } = neo(1);
    await f.sfalma('απέτυχε για dokimi@example.invalid');
    assert.doesNotMatch(stalthikan[0], /@example/);
  });

  test('N ως παράμετρος: gefyra_sfalmata_eidopoiisi στις ρυθμίσεις, αλλιώς η προεπιλογή', () => {
    assert.equal(sfalmataApoRythmiseis({ gefyra_sfalmata_eidopoiisi: 5 }), 5);
    assert.equal(sfalmataApoRythmiseis({}), SFALMATA_PRIN_EIDOPOIISI);
    assert.equal(sfalmataApoRythmiseis({ gefyra_sfalmata_eidopoiisi: 0 }), SFALMATA_PRIN_EIDOPOIISI);
    assert.equal(sfalmataApoRythmiseis({ gefyra_sfalmata_eidopoiisi: 'x' }), SFALMATA_PRIN_EIDOPOIISI);
    assert.equal(sfalmataApoRythmiseis(undefined), SFALMATA_PRIN_EIDOPOIISI);
  });
});

test('ο βρόχος του bot: φύλακας κώδικα ΚΑΙ φύλακας σφαλμάτων συνδεδεμένοι', () => {
  const k = readFileSync(new URL('../egkriseis_telegram.mjs', import.meta.url), 'utf8');
  assert.match(k, /fylakasKodika\(\{ apotypoma: \(\) => apotypomaKodika\(RIZA\) \}\)/);
  assert.match(k, /if \(!mia && kodikas\.allaxe\(\)\) \{[^}]*epanekkinisi = true;\s*break;/);
  assert.match(k, /fylakasSfalmatonGefyras\(\{ N: sfalmataApoRythmiseis\(rythmiseis\)/);
  // TG-ΤΑΧ-01: ο φύλακας μέσα στο gyrosMeFylaka, στον βρόχο (χωρίς worker) και στον worker της γέφυρας
  assert.match(k, /gyrosMeFylaka\(\{ gefyra, erga: ergaApoConfig, fylakas: sfalmataGefyras, log: d\.log \}\)/);
  assert.match(k, /sfalmata: sfalmataApoRythmiseis\(rythmiseis\)/);
  // η επανεκκίνηση γίνεται ΜΕΤΑ την απελευθέρωση της κλειδαριάς (ίδιο spawn με τον συγχρονισμό του bot)
  assert.ok(k.indexOf('kodikas.allaxe()') < k.indexOf('} finally { await ergatis.stamata();'));
});
