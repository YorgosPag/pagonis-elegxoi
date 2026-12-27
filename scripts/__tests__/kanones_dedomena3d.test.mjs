// Κανόνες της βάσης για τα δεδομένα 3D (dedomena3d/$ergo): διαβάζουν μόνο τα μέλη του έργου, ο client δεν γράφει ποτέ.
// Τρέχει στον Firebase emulator: στο CI μόνο του (emulator_vasis.mjs), αλλού με:
//   firebase emulators:exec --only database --project demo-elegxoi "node --test scripts/__tests__/kanones_dedomena3d.test.mjs"
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { hostEmulator } from './emulator_vasis.mjs';

const KANONES = readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8');
const HOST = await hostEmulator();
const NS = process.env.GCLOUD_PROJECT ? `${process.env.GCLOUD_PROJECT}-default-rtdb` : 'demo-elegxoi-default-rtdb';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid, email) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, user_id: uid, email, email_verified: true, iat: 1, exp: 9999999999, aud: 'demo-elegxoi', iss: 'https://securetoken.google.com/demo-elegxoi', firebase: { sign_in_provider: 'google.com' } })}.`;
const ERGO = 'dokimi', MELOS = { uid: 'u-melos', email: 'melos@dokimi.example' }, XENOS = { uid: 'u-xenos', email: 'xenos@dokimi.example' };
const k = e => e.replaceAll('.', ',');
const SHA = 'a'.repeat(64);

async function kliisi(methodos, diadromi, soma, xristis = 'owner') {
  const auth = xristis === 'owner' ? '' : `&auth=${token(xristis.uid, xristis.email)}`;
  const r = await fetch(`http://${HOST}/${diadromi}.json?ns=${NS}${auth}`, {
    method: methodos, headers: xristis === 'owner' ? { Authorization: 'Bearer owner' } : {}, body: soma === undefined ? undefined : JSON.stringify(soma),
  });
  return { ok: r.ok, status: r.status, timi: await r.json().catch(() => null) };
}

test('emulator: κανόνες δεδομένων 3D', { skip: !HOST && 'χωρίς FIREBASE_DATABASE_EMULATOR_HOST' }, async t => {
  assert.ok((await fetch(`http://${HOST}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: KANONES })).ok);
  assert.ok((await kliisi('PUT', '', { epitrepomenoi: { [ERGO]: { [k(MELOS.email)]: true } } })).ok);
  const D = `dedomena3d/${ERGO}`;

  await t.test('σπορά από διαχειριστή (όπως το script· ο admin προσπερνά κανόνες και .validate, γι αυτό τα σχήματα ελέγχονται στατικά στο dedomena3d.test.mjs)', async () => {
    assert.equal((await kliisi('PUT', `${D}/index`, { sha: SHA, json: '{}' })).ok, true);
    assert.equal((await kliisi('PUT', `${D}/orofoi/1`, { sha: SHA, json: '{"a":1}' })).ok, true);
    assert.equal((await kliisi('PUT', `${D}/orofoi/st`, { sha: SHA, json: '{}' })).ok, true);
    assert.equal((await kliisi('PUT', `${D}/ids`, { sha: SHA, json: '{"ekdosi_sxhmatos":1}' })).ok, true);
  });

  await t.test('ανάγνωση μόνο για τα μέλη του έργου· εγγραφή από client ποτέ', async () => {
    assert.equal((await kliisi('GET', D, undefined, MELOS)).ok, true);
    assert.equal((await kliisi('GET', `${D}/index`, undefined, MELOS)).ok, true);
    assert.equal((await kliisi('GET', D, undefined, XENOS)).ok, false, 'όχι μέλος');
    assert.equal((await kliisi('GET', 'dedomena3d/allo', undefined, MELOS)).ok, false, 'άλλο έργο');
    assert.equal((await kliisi('GET', 'dedomena3d', undefined, MELOS)).ok, false, 'όχι όλη η λίστα');
    assert.equal((await kliisi('PUT', `${D}/index`, { sha: SHA, json: '{}' }, MELOS)).ok, false, 'μέλος δεν γράφει');
    assert.equal((await kliisi('PUT', `${D}/orofoi/9`, { sha: SHA, json: '{}' }, MELOS)).ok, false);
    assert.equal((await kliisi('DELETE', `${D}/orofoi/1`, undefined, MELOS)).ok, false, 'ούτε σβήνει');
    assert.equal((await kliisi('GET', `${D}/ids`, undefined, MELOS)).ok, true, 'ΣΥΓ-09: το ids διαβάζεται');
    assert.equal((await kliisi('PUT', `${D}/ids`, { sha: SHA, json: '{}' }, MELOS)).ok, false, 'και δεν γράφεται από client');
  });
});
