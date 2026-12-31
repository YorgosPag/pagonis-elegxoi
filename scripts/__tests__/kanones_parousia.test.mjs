// ΠΑΡΟΥΣΙΑ-01: κανόνες της βάσης για το «Συνδεδεμένος τώρα» (parousia/$ergo/$uid/$syndesi).
// 1) Στατικοί έλεγχοι του database.rules.json: τρέχουν πάντα.
// 2) Στον Firebase emulator (Realtime Database), στο CI πάντα και αλλού όταν υπάρχει:
//      firebase emulators:exec --only database --project demo-elegxoi "node --test scripts/__tests__/kanones_parousia.test.mjs"
//    Στο CI τον σηκώνει το ίδιο το τεστ (emulator_vasis.mjs)· αλλού, χωρίς FIREBASE_DATABASE_EMULATOR_HOST, παραλείπονται.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { RIZA } from '../../public/parousia.js';
import { hostEmulator } from './emulator_vasis.mjs';

const KANONES = readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8');
const R = JSON.parse(KANONES).rules;
const PROSVASI = R.erga.$ergo['.read'];

test('κανόνες: parousia/$ergo — ανάγνωση όπως το episkepseis· γραφή / διαγραφή μόνο της δικής σου σύνδεσης', () => {
  assert.equal(RIZA, 'parousia');
  const P = R.parousia.$ergo;
  assert.equal(P['.read'], PROSVASI);
  assert.equal(P['.read'], R.episkepseis.$ergo['.read']);
  assert.equal(P['.write'], undefined, 'καμία γραφή πάνω από τη σύνδεση');
  assert.equal(P.$uid['.write'], undefined, 'ούτε σβήσιμο όλων των συνδέσεων ενός uid με μία εντολή');
  const S = P.$uid.$syndesi;
  assert.equal(S['.write'], `${PROSVASI} && auth.uid == $uid`, 'επιτρέπεται και η διαγραφή (onDisconnect)');
  assert.ok(S['.validate'].includes("newData.hasChildren(['m', 't'])"), S['.validate']);
  assert.ok(S['.validate'].includes('$syndesi.matches(/^[-0-9A-Za-z_]{20}$/)'), 'κλειδί push της Firebase');
  assert.match(S.t['.validate'], /newData\.val\(\) == now/, 'ώρα μόνο του διακομιστή');
  assert.match(S.m['.validate'], /\[a-f0-9\]\{64\}/, 'μόνο ψευδώνυμο SHA-256');
  assert.equal(S.$allo['.validate'], false, 'κανένα άλλο πεδίο (π.χ. email, όνομα)');
  assert.doesNotMatch(KANONES, /@[a-z0-9-]+\./i, 'κανένα email στους κανόνες');
});

// ---------------- emulator ----------------
const HOST = await hostEmulator();
const NS = process.env.GCLOUD_PROJECT ? `${process.env.GCLOUD_PROJECT}-default-rtdb` : 'demo-elegxoi-default-rtdb';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid, email) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, user_id: uid, email, email_verified: true, iat: 1, exp: 9999999999, aud: 'demo-elegxoi', iss: 'https://securetoken.google.com/demo-elegxoi', firebase: { sign_in_provider: 'google.com' } })}.`;
const ERGO = 'dokimi';
const MELOS = { uid: 'u-melos', email: 'melos@dokimi.example' }, ALLOS = { uid: 'u-allos', email: 'allos@dokimi.example' };
const XENOS = { uid: 'u-xenos', email: 'xenos@dokimi.example' };
const k = e => e.replaceAll('.', ',');
const sha = e => createHash('sha256').update(e).digest('hex');
const S1 = '-NabcdefghijKLMNOPQ1', S2 = '-NabcdefghijKLMNOPQ2';

async function kliisi(methodos, diadromi, soma, xristis = 'owner') {
  const auth = xristis === 'owner' ? '' : `&auth=${token(xristis.uid, xristis.email)}`;
  const r = await fetch(`http://${HOST}/${diadromi}.json?ns=${NS}${auth}`, {
    method: methodos, headers: xristis === 'owner' ? { Authorization: 'Bearer owner' } : {}, body: soma === undefined ? undefined : JSON.stringify(soma),
  });
  return { ok: r.ok, status: r.status, timi: await r.json().catch(() => null) };
}
const TS = { '.sv': 'timestamp' };
const eggrafi = x => ({ m: sha(x.email), t: TS });

test('emulator: κανόνες «Συνδεδεμένος τώρα»', { skip: !HOST && 'χωρίς FIREBASE_DATABASE_EMULATOR_HOST' }, async t => {
  const r0 = await fetch(`http://${HOST}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: KANONES });
  assert.ok(r0.ok, await r0.text());
  const arxi = async () => {
    assert.ok((await kliisi('PUT', '', { epitrepomenoi: { [ERGO]: { [k(MELOS.email)]: true, [k(ALLOS.email)]: true } } })).ok);
  };
  const P = `parousia/${ERGO}`;

  await t.test('μέλος γράφει και σβήνει τη δική του σύνδεση· όχι ξένο uid, όχι ξένος', async () => {
    await arxi();
    assert.equal((await kliisi('PUT', `${P}/${XENOS.uid}/${S1}`, eggrafi(XENOS), XENOS)).ok, false, 'χωρίς πρόσβαση στο έργο');
    assert.equal((await kliisi('PUT', `${P}/${ALLOS.uid}/${S1}`, eggrafi(MELOS), MELOS)).ok, false, 'ξένο uid');
    assert.equal((await kliisi('PUT', `${P}/${MELOS.uid}/${S1}`, eggrafi(MELOS), MELOS)).ok, true);
    assert.equal((await kliisi('PUT', `${P}/${MELOS.uid}/${S2}`, eggrafi(MELOS), MELOS)).ok, true, 'δεύτερη καρτέλα');
    assert.equal((await kliisi('DELETE', `${P}/${MELOS.uid}/${S1}`, undefined, ALLOS)).ok, false, 'ούτε διαγραφή ξένης');
    assert.equal((await kliisi('DELETE', `${P}/${MELOS.uid}/${S1}`, undefined, MELOS)).ok, true, 'η διαγραφή του onDisconnect');
    assert.equal((await kliisi('DELETE', P, undefined, MELOS)).ok, false);
  });

  await t.test('σχήμα: ώρα διακομιστή, ψευδώνυμο 64 hex, κλειδί push, κανένα άλλο πεδίο', async () => {
    await arxi();
    const U = `${P}/${MELOS.uid}/${S1}`;
    assert.equal((await kliisi('PUT', U, { ...eggrafi(MELOS), t: 1 }, MELOS)).ok, false, 'ώρα από τον πελάτη');
    assert.equal((await kliisi('PUT', U, { ...eggrafi(MELOS), m: MELOS.email }, MELOS)).ok, false, 'email αντί για ψευδώνυμο');
    assert.equal((await kliisi('PUT', U, { ...eggrafi(MELOS), onoma: 'Χ' }, MELOS)).ok, false, 'άγνωστο πεδίο');
    assert.equal((await kliisi('PUT', `${P}/${MELOS.uid}/oxi-push`, eggrafi(MELOS), MELOS)).ok, false, 'άκυρο κλειδί σύνδεσης');
    assert.equal((await kliisi('PUT', `${P}/${MELOS.uid}`, { [S1]: eggrafi(MELOS) }, MELOS)).ok, false, 'όχι από πάνω');
    assert.equal((await kliisi('PUT', U, eggrafi(MELOS), MELOS)).ok, true);
  });

  await t.test('ανάγνωση: μόνο τα μέλη του έργου', async () => {
    await arxi();
    assert.ok((await kliisi('PUT', `${P}/${MELOS.uid}/${S1}`, eggrafi(MELOS), MELOS)).ok);
    assert.equal((await kliisi('GET', P, undefined, ALLOS)).ok, true);
    assert.equal((await kliisi('GET', P, undefined, XENOS)).ok, false);
    assert.equal((await kliisi('GET', 'parousia/allo', undefined, MELOS)).ok, false, 'άλλο έργο');
  });
});
