// Το βοηθητικό που σηκώνει τον emulator της βάσης για τα kanones_*.test.mjs: πότε ξεκινά, και ποιο jar δέχεται. Χωρίς δίκτυο.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fereJar, hostEmulator } from './emulator_vasis.mjs';

test('emulator που τρέχει ήδη· αλλού από το CI δεν ξεκινά τίποτα', async () => {
  assert.equal(await hostEmulator({ FIREBASE_DATABASE_EMULATOR_HOST: '127.0.0.1:9000', CI: 'true' }), '127.0.0.1:9000');
  assert.equal(await hostEmulator({}), null);
});

/** Ψεύτικος διακομιστής: /lista και /jar. `apantiseis`: τι δίνει κάθε διεύθυνση με τη σειρά, η τελευταία μένει (αριθμός = σφάλμα HTTP, 'kopi' = κομμένη σύνδεση). */
async function diakomistis(t, apantiseis = {}) {
  const jar = Buffer.from('συνθετικό jar'), sha = createHash('sha256').update(jar).digest('hex'), klisis = { lista: 0, jar: 0 };
  const s = createServer((req, res) => {
    const eidos = req.url.slice(1), seira = apantiseis[eidos] ?? [200], a = seira[Math.min(klisis[eidos]++, seira.length - 1)];
    if (a === 'kopi') return req.socket.destroy();
    if (typeof a === 'string') return res.end(JSON.stringify({ database: { remoteUrl: `${url}/jar`, expectedChecksumSHA256: a } }));
    res.writeHead(a).end(eidos === 'jar' ? jar : JSON.stringify({ database: { remoteUrl: `${url}/jar`, expectedChecksumSHA256: sha } }));
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${s.address().port}`, f = mkdtempSync(join(tmpdir(), 'emulator-'));
  t.after(() => { s.close(); rmSync(f, { recursive: true, force: true }); });
  return { f, jar, klisis, fere: () => fereJar(f, { lista: `${url}/lista`, anamones: [1, 2, 4, 8] }) };
}

test('jar: μόνο με το αποτύπωμα της λίστας· ό,τι δεν έγινε δεκτό δεν γράφτηκε', async t => {
  const allo = await diakomistis(t, { lista: ['f'.repeat(64)] });
  await assert.rejects(allo.fere(), /έχει sha256 .*περιμέναμε f{64}/);
  assert.equal(readdirSync(allo.f).some(a => a.includes('.jar')), false);
  assert.equal(allo.klisis.jar, 1, 'λάθος αποτύπωμα: καμία δεύτερη προσπάθεια');
  const xoris = await diakomistis(t, { lista: [''] });
  await assert.rejects(xoris.fere(), /δεν δίνει sha256/);
  assert.deepEqual(readdirSync(xoris.f), []);
});

test('λίστα και jar κατεβαίνουν μία φορά, όσα τεστ κι αν τα ζητήσουν μαζί', async t => {
  const d = await diakomistis(t), ola = await Promise.all([d.fere(), d.fere(), d.fere(), d.fere()]);
  assert.equal(new Set(ola).size, 1);
  assert.deepEqual(readFileSync(ola[0]), d.jar);
  assert.deepEqual(d.klisis, { lista: 1, jar: 1 });
  writeFileSync(ola[0], 'χαλασμένο');
  await d.fere();
  assert.deepEqual([d.klisis, readFileSync(ola[0])], [{ lista: 1, jar: 2 }, d.jar], 'χαλασμένο jar ξανακατεβαίνει');
  assert.equal(readdirSync(d.f).length, 2, 'κανένα προσωρινό αρχείο, κανένα κλείδωμα');
});

test('λήψη: ξαναδοκιμάζει σε 429, 5xx και σφάλμα δικτύου, και σταματά αμέσως σε κάθε άλλο', async t => {
  const perna = await diakomistis(t, { lista: [503, 503, 200], jar: ['kopi', 429, 200] });
  assert.deepEqual(readFileSync(await perna.fere()), perna.jar);
  assert.deepEqual(perna.klisis, { lista: 3, jar: 3 });
  const pesmeno = await diakomistis(t, { lista: [503] });
  await assert.rejects(pesmeno.fere(), /\/lista → 503 και στις 5 προσπάθειες/);
  assert.equal(pesmeno.klisis.lista, 5);
  const leipei = await diakomistis(t, { jar: [404] });
  await assert.rejects(leipei.fere(), /\/jar → 404$/);
  assert.equal(leipei.klisis.jar, 1);
  for (const d of [pesmeno, leipei]) assert.equal(readdirSync(d.f).some(a => /kleidoma|\.jar/.test(a)), false, 'το κλείδωμα έφυγε');
});

test('κάθε τεστ κανόνων παίρνει τον emulator από εδώ: αλλιώς στο CI θα παραλειπόταν σιωπηλά', () => {
  const D = import.meta.dirname, me = readdirSync(D).filter(a => /^kanones_.*\.test\.mjs$/.test(a) && readFileSync(join(D, a), 'utf8').includes('/.settings/rules.json'));
  assert.ok(me.length >= 6, me.join(', '));
  for (const a of me) assert.match(readFileSync(join(D, a), 'utf8'), /^const HOST = await hostEmulator\(\);$/m, a);
});
