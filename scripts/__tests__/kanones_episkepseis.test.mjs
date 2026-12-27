// ΕΙΔΕ-01: κανόνες της βάσης για το «Είδε την έκδοση» (episkepseis/$ergo/$ekdosi/$uid).
// 1) Στατικοί έλεγχοι του database.rules.json: τρέχουν πάντα.
// 2) Στον Firebase emulator (Realtime Database), στο CI πάντα και αλλού όταν υπάρχει:
//      firebase emulators:exec --only database --project demo-elegxoi "node --test scripts/__tests__/kanones_episkepseis.test.mjs"
//    Στο CI τον σηκώνει το ίδιο το τεστ (emulator_vasis.mjs)· αλλού, χωρίς FIREBASE_DATABASE_EMULATOR_HOST, παραλείπονται.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { EKDOSI_RE, RIZA } from '../../public/episkepseis.js';
import { hostEmulator } from './emulator_vasis.mjs';

const KANONES = readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8');
const R = JSON.parse(KANONES).rules;
const PROSVASI = R.erga.$ergo['.read'];

test('κανόνες: episkepseis/$ergo — ανάγνωση με την ΙΔΙΑ πρόσβαση με τα θέματα· γραφή μόνο του δικού uid, μία φορά', () => {
  assert.equal(RIZA, 'episkepseis');
  const E = R.episkepseis.$ergo;
  assert.equal(E['.read'], PROSVASI);
  assert.equal(E['.read'], R.themata.$ergo['.read']);
  assert.equal(E['.write'], undefined, 'καμία γραφή πάνω από τον κόμβο του χρήστη');
  assert.equal(E.$ekdosi['.write'], undefined);
  const U = E.$ekdosi.$uid;
  assert.ok(U['.write'].startsWith(PROSVASI + ' && '), U['.write']);
  for (const k of ['auth.uid == $uid', '!data.exists()', 'newData.exists()']) assert.ok(U['.write'].includes(k), k);
  assert.match(U.t['.validate'], /newData\.val\(\) == now/, 'ώρα μόνο του διακομιστή');
  assert.match(U.m['.validate'], /\[a-f0-9\]\{64\}/, 'μόνο ψευδώνυμο SHA-256');
  assert.equal(U.$allo['.validate'], false, 'κανένα άλλο πεδίο (π.χ. email, όνομα)');
  assert.doesNotMatch(KANONES, /@[a-z0-9-]+\./i, 'κανένα email στους κανόνες');
  // ίδιο σχήμα έκδοσης με το episkepseis.js (με παύλες στο κλειδί)
  assert.equal(`/${EKDOSI_RE.source.replace('\\.', '-')}/`, '/^[0-9]{1,4}(-[0-9]{1,4}){1,2}$/');
  assert.ok(U['.validate'].includes('$ekdosi.matches(/^[0-9]{1,4}(-[0-9]{1,4}){1,2}$/)'), U['.validate']);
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

async function kliisi(methodos, diadromi, soma, xristis = 'owner') {
  const auth = xristis === 'owner' ? '' : `&auth=${token(xristis.uid, xristis.email)}`;
  const r = await fetch(`http://${HOST}/${diadromi}.json?ns=${NS}${auth}`, {
    method: methodos, headers: xristis === 'owner' ? { Authorization: 'Bearer owner' } : {}, body: soma === undefined ? undefined : JSON.stringify(soma),
  });
  return { ok: r.ok, status: r.status, timi: await r.json().catch(() => null) };
}
const TS = { '.sv': 'timestamp' };
const eggrafi = (x, ekdosi = '45.22.0') => ({ t: TS, ekdosi, m: sha(x.email) });

test('emulator: κανόνες «Είδε την έκδοση»', { skip: !HOST && 'χωρίς FIREBASE_DATABASE_EMULATOR_HOST' }, async t => {
  const r0 = await fetch(`http://${HOST}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: KANONES });
  assert.ok(r0.ok, await r0.text());
  const arxi = async () => {
    assert.ok((await kliisi('PUT', '', { epitrepomenoi: { [ERGO]: { [k(MELOS.email)]: true, [k(ALLOS.email)]: true } } })).ok);
  };
  const P = `episkepseis/${ERGO}/45-22-0`;

  await t.test('μέλος γράφει τη δική του επίσκεψη ΜΙΑ φορά· όχι ξένο uid, όχι ξένος', async () => {
    await arxi();
    assert.equal((await kliisi('PUT', `${P}/${XENOS.uid}`, eggrafi(XENOS), XENOS)).ok, false, 'χωρίς πρόσβαση στο έργο');
    assert.equal((await kliisi('PUT', `${P}/${ALLOS.uid}`, eggrafi(MELOS), MELOS)).ok, false, 'ξένο uid');
    assert.equal((await kliisi('PUT', `${P}/${MELOS.uid}`, eggrafi(MELOS), MELOS)).ok, true);
    assert.equal((await kliisi('PUT', `${P}/${MELOS.uid}`, eggrafi(MELOS), MELOS)).ok, false, 'δεύτερη φορά');
    assert.equal((await kliisi('PUT', `${P}/${MELOS.uid}/t`, TS, MELOS)).ok, false, 'ούτε αλλαγή ώρας');
    assert.equal((await kliisi('DELETE', `${P}/${MELOS.uid}`, undefined, MELOS)).ok, false, 'ούτε διαγραφή');
    assert.equal((await kliisi('DELETE', `episkepseis/${ERGO}`, undefined, MELOS)).ok, false);
  });

  await t.test('σχήμα: ώρα διακομιστή, έκδοση = κλειδί, ψευδώνυμο 64 hex, κανένα άλλο πεδίο', async () => {
    await arxi();
    const U = `${P}/${MELOS.uid}`;
    assert.equal((await kliisi('PUT', U, { ...eggrafi(MELOS), t: 1 }, MELOS)).ok, false, 'ώρα από τον πελάτη');
    assert.equal((await kliisi('PUT', U, eggrafi(MELOS, '45.21.0'), MELOS)).ok, false, 'έκδοση ≠ κλειδί');
    assert.equal((await kliisi('PUT', U, { ...eggrafi(MELOS), m: MELOS.email }, MELOS)).ok, false, 'email αντί για ψευδώνυμο');
    assert.equal((await kliisi('PUT', U, { ...eggrafi(MELOS), onoma: 'Χ' }, MELOS)).ok, false, 'άγνωστο πεδίο');
    assert.equal((await kliisi('PUT', `episkepseis/${ERGO}/oxi-ekdosi/${MELOS.uid}`, eggrafi(MELOS), MELOS)).ok, false, 'άκυρο κλειδί έκδοσης');
    assert.equal((await kliisi('PUT', U, { t: TS, ekdosi: '45.22.0' }, MELOS)).ok, false, 'χωρίς m');
    assert.equal((await kliisi('PUT', U, eggrafi(MELOS), MELOS)).ok, true);
    const v = (await kliisi('GET', U, undefined, MELOS)).timi;
    assert.ok(Number.isFinite(v.t) && Math.abs(v.t - Date.now()) < 60_000);
  });

  await t.test('ανάγνωση: μόνο τα μέλη του έργου', async () => {
    await arxi();
    assert.ok((await kliisi('PUT', `${P}/${MELOS.uid}`, eggrafi(MELOS), MELOS)).ok);
    assert.equal((await kliisi('GET', P, undefined, ALLOS)).ok, true);
    assert.equal((await kliisi('GET', P, undefined, XENOS)).ok, false);
    assert.equal((await kliisi('GET', 'episkepseis/allo', undefined, MELOS)).ok, false, 'άλλο έργο');
  });
});
