// Κανόνες της βάσης για τον χρόνο μελών (xronos/$ergo/$uid, ADR-0043).
// 1) Στατικοί έλεγχοι του database.rules.json: τρέχουν πάντα.
// 2) Στον Firebase emulator: στο CI πάντα (emulator_vasis.mjs), αλλού μόνο με FIREBASE_DATABASE_EMULATOR_HOST.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PARAMETROI_XRONOU, RIZA } from '../../public/xronos_melon.js';
import { hostEmulator } from './emulator_vasis.mjs';

const KANONES = readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8');
const R = JSON.parse(KANONES).rules;
const PROSVASI = R.erga.$ergo['.read'];

test('κανόνες: xronos/$ergo, ανάγνωση μόνο για μέλη, εγγραφή μόνο στο δικό σου uid, ίδια όρια με τον κώδικα', () => {
  assert.equal(RIZA, 'xronos');
  const X = R.xronos.$ergo, U = X.$uid;
  assert.equal(X['.read'], PROSVASI);
  assert.equal(X['.write'], undefined);
  assert.equal(U['.write'], `${PROSVASI} && auth.uid == $uid && newData.exists()`);
  assert.equal(U.t['.validate'], 'newData.val() == now');
  assert.equal(U.$allo['.validate'], false);
  assert.ok(U['.validate'].includes(`<= ${PARAMETROI_XRONOU.megistoS} `));
  assert.ok(U['.validate'].includes(`>= ${PARAMETROI_XRONOU.kenoMs - 5000} `), 'πέντε δευτερόλεπτα περιθώριο για το ρολόι του υπολογιστή');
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

test('emulator: κανόνες του χρόνου μελών', { skip: !HOST && 'χωρίς FIREBASE_DATABASE_EMULATOR_HOST' }, async t => {
  const r0 = await fetch(`http://${HOST}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: KANONES });
  assert.ok(r0.ok, await r0.text());
  const X = `xronos/${ERGO}`, U = `${X}/${MELOS.uid}`, m = sha(MELOS.email);
  const nea = { m, t: TS, eisodos: TS, episkepsi: 0, synolo: 0 };
  /** Η βάση με μία εγγραφή του μέλους που γράφτηκε πριν από `prinS` δευτερόλεπτα (null: καμία). Επιστρέφει την εγγραφή. */
  const arxi = async prinS => {
    const t0 = Date.now() - prinS * 1000, e = prinS === null ? null : { m, t: t0, eisodos: t0 - 100_000, episkepsi: 100, synolo: 1000 };
    assert.ok((await kliisi('PUT', '', { epitrepomenoi: { [ERGO]: { [k(MELOS.email)]: true, [k(ALLOS.email)]: true } }, ...(e && { xronos: { [ERGO]: { [MELOS.uid]: e } } }) })).ok);
    return e;
  };
  const grapse = async (soma, x = MELOS, d = U) => (await kliisi('PUT', d, soma, x)).ok;
  const syn = (e, s, alla = {}) => ({ ...e, t: TS, episkepsi: e.episkepsi + s, synolo: e.synolo + s, ...alla });

  await t.test('ο καθένας γράφει μόνο τα δικά του και δεν τα σβήνει', async () => {
    await arxi(null);
    assert.equal(await grapse({ ...nea, m: sha(XENOS.email) }, XENOS, `${X}/${XENOS.uid}`), false, 'όχι μέλος');
    assert.equal(await grapse(nea, MELOS, `${X}/${ALLOS.uid}`), false, 'ξένο uid');
    assert.equal(await grapse({ [MELOS.uid]: nea }, MELOS, X), false, 'όχι από πάνω');
    assert.equal(await grapse(nea), true);
    assert.equal((await kliisi('DELETE', U, undefined, MELOS)).ok, false);
    assert.equal((await kliisi('DELETE', U, undefined, ALLOS)).ok, false);
  });

  await t.test('διαβάζουν μόνο τα μέλη του έργου', async () => {
    await arxi(60);
    assert.equal((await kliisi('GET', X, undefined, ALLOS)).ok, true);
    assert.equal((await kliisi('GET', U, undefined, MELOS)).ok, true);
    assert.equal((await kliisi('GET', X, undefined, XENOS)).ok, false);
    assert.equal((await kliisi('GET', 'xronos/allo', undefined, MELOS)).ok, false, 'άλλο έργο');
  });

  await t.test('πρώτη εγγραφή: μηδενικοί χρόνοι, ώρα διακομιστή, κανένα άλλο πεδίο', async () => {
    await arxi(null);
    for (const [ti, alla] of Object.entries({ 'έτοιμο σύνολο': { synolo: 500 }, 'έτοιμη επίσκεψη': { episkepsi: 5 }, 'ώρα από τον υπολογιστή': { t: 1 }, 'είσοδος στο παρελθόν': { eisodos: 1 },
      'email αντί για ψευδώνυμο': { m: MELOS.email }, 'άγνωστο πεδίο': { onoma: 'Χ' }, 'κείμενο αντί για αριθμό': { synolo: '0' }, 'λείπει πεδίο': { synolo: null } })) {
      assert.equal(await grapse({ ...nea, ...alla }), false, ti);
    }
    assert.equal(await grapse(nea), true);
  });

  await t.test('ο χρόνος αυξάνεται το πολύ όσο πέρασε από την προηγούμενη εγγραφή', async () => {
    let e = await arxi(60);
    assert.equal(await grapse(syn(e, 120)), false, 'περισσότερο από όσο πέρασε');
    assert.equal(await grapse(syn(e, -10)), false, 'προς τα πίσω');
    assert.equal(await grapse(syn(e, 0)), false, 'χωρίς αλλαγή');
    assert.equal(await grapse(syn(e, 10.5)), false, 'δεκαδικά');
    assert.equal(await grapse(syn(e, 60, { episkepsi: 100 })), false, 'σύνολο χωρίς επίσκεψη');
    assert.equal(await grapse(syn(e, 60, { eisodos: e.eisodos - 1 })), false, 'άλλη είσοδος');
    assert.equal(await grapse(syn(e, 60)), true);
    assert.equal(await grapse(syn(syn(e, 60), 60)), false, 'δεύτερη καρτέλα την ίδια στιγμή');
    e = await arxi(1000);
    assert.equal(await grapse(syn(e, 301)), false, 'πάνω από το όριο ανά εγγραφή');
    assert.equal(await grapse(syn(e, 300)), true);
  });

  await t.test('νέα επίσκεψη μόνο μετά από μισή ώρα, με το ίδιο σύνολο', async () => {
    const neaE = e => ({ ...e, t: TS, eisodos: TS, episkepsi: 0 });
    let e = await arxi(600);
    assert.equal(await grapse(neaE(e)), false, 'νωρίς');
    e = await arxi(1801);
    assert.equal(await grapse({ ...neaE(e), synolo: 0 }), false, 'μηδενισμός του συνόλου');
    assert.equal(await grapse(neaE(e)), true);
  });
});
