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

test('jar: μόνο με το αποτύπωμα της λίστας, και κατεβαίνει μία φορά', async t => {
  const f = mkdtempSync(join(tmpdir(), 'emulator-')), soma = Buffer.from('συνθετικό jar'), sosto = createHash('sha256').update(soma).digest('hex');
  let lipseis = 0;
  const s = createServer((req, res) => {
    const [, eidos, sha] = req.url.split('/'), url = `http://127.0.0.1:${s.address().port}`;
    if (eidos === 'lista') return res.end(JSON.stringify({ database: { remoteUrl: `${url}/${sha === 'leipei' ? 'leipei' : 'jar'}`, expectedChecksumSHA256: sha === 'leipei' ? sosto : sha } }));
    lipseis++;
    res.writeHead(eidos === 'jar' ? 200 : 404).end(soma);
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  t.after(() => { s.close(); rmSync(f, { recursive: true, force: true }); });
  const lista = sha => `http://127.0.0.1:${s.address().port}/lista/${sha}`;

  await assert.rejects(fereJar(f, lista('f'.repeat(64))), /έχει sha256 .*περιμέναμε f{64}/);
  await assert.rejects(fereJar(f, lista('leipei')), /404/);
  await assert.rejects(fereJar(f, lista('')), /δεν δίνει sha256/);
  assert.deepEqual(readdirSync(f), [], 'ό,τι δεν έγινε δεκτό δεν γράφτηκε');
  const jar = await fereJar(f, lista(sosto));
  assert.deepEqual(readFileSync(jar), soma);
  lipseis = 0;
  await fereJar(f, lista(sosto));
  assert.equal(lipseis, 0);
  writeFileSync(jar, 'χαλασμένο');
  await fereJar(f, lista(sosto));
  assert.deepEqual([lipseis, readFileSync(jar)], [1, soma], 'χαλασμένο αρχείο ξανακατεβαίνει');
  assert.equal(readdirSync(f).length, 1, 'κανένα προσωρινό αρχείο');
});

test('κάθε τεστ κανόνων παίρνει τον emulator από εδώ: αλλιώς στο CI θα παραλειπόταν σιωπηλά', () => {
  const D = import.meta.dirname, me = readdirSync(D).filter(a => /^kanones_.*\.test\.mjs$/.test(a) && readFileSync(join(D, a), 'utf8').includes('/.settings/rules.json'));
  assert.ok(me.length >= 6, me.join(', '));
  for (const a of me) assert.match(readFileSync(join(D, a), 'utf8'), /^const HOST = await hostEmulator\(\);$/m, a);
});
