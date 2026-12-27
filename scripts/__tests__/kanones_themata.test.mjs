// Κανόνες της βάσης για τα ΚΟΙΝΑ θέματα 3D (themata/$ergo): ποιος διαβάζει, ποιος γράφει, ποιος κλείνει, ποιος σβήνει.
// 1) Στατικοί έλεγχοι του database.rules.json: τρέχουν πάντα.
// 2) Στον Firebase emulator (Realtime Database), στο CI πάντα και αλλού όταν υπάρχει: τρέχουν με
//      firebase emulators:exec --only database --project demo-elegxoi "node --test scripts/__tests__/kanones_themata.test.mjs"
//    Στο CI τον σηκώνει το ίδιο το τεστ (emulator_vasis.mjs)· αλλού, χωρίς FIREBASE_DATABASE_EMULATOR_HOST, παραλείπονται.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { hostEmulator } from './emulator_vasis.mjs';

const KANONES = readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8');
const R = JSON.parse(KANONES).rules;
const PROSVASI = R.erga.$ergo['.read'];

test('κανόνες: themata/$ergo με την ΙΔΙΑ πρόσβαση με τα erga (epitrepomenoi), κανένα email μέσα στους κανόνες', () => {
  assert.equal(R['.read'], false); assert.equal(R['.write'], false);
  assert.equal(R.themata.$ergo['.read'], PROSVASI);
  for (const k of [R.themata.$ergo.$guid['.write'], R.themata.$ergo.$guid.katastasi['.write'], R.themata.$ergo.$guid.ypefthynos['.write'], R.themata.$ergo.$guid.sxolia.$sx['.write']]) {
    assert.ok(k.startsWith(PROSVASI + ' && '), k);
  }
  assert.doesNotMatch(KANONES, /@[a-z0-9-]+\./i, 'κανένα email στους κανόνες');
  assert.match(R.themata.$ergo.$guid.katastasi['.validate'], /root\.child\('diaxeiristes'\)/, '«Κλειστό» μόνο ο διαχειριστής');
  for (const k of ['erga', 'meletes', 'montela']) assert.equal(Object.keys(R[k].$ergo).join(), '.read', `${k}: μόνο ανάγνωση, όπως πριν`);
});

test('ΘΕΜ-ΑΡ κανόνες: themata_ar = ίδια ανάγνωση με τα themata, ΚΑΜΙΑ εγγραφή από τη σελίδα (μόνο η γέφυρα, CLI διαχειριστή)', async () => {
  const A = R.themata_ar.$ergo;
  assert.equal(A['.read'], PROSVASI);
  assert.equal(A['.write'], undefined);
  assert.equal(A.$guid['.write'], false);
  assert.match(A.$guid['.validate'], /newData\.isNumber\(\)/);
  assert.equal(R.themata_ar['.write'], undefined);
  const { RIZA_ARITHMON } = await import('../../public/v3/arithmoi_thematon.js');
  const G = await import('../gefyra_thematon.mjs');
  assert.equal(RIZA_ARITHMON, 'themata_ar'); assert.equal(G.RIZA_ARITHMON, 'themata_ar');
});

test('κανόνες: όρια = όρια του v3/themata_vasi.js', async () => {
  const V = await import('../../public/v3/themata_vasi.js');
  assert.match(R.themata.$ergo.$guid.json['.validate'], new RegExp(`length <= ${V.ORIO_JSON}\\b`));
  assert.match(R.themata.$ergo.$guid.stigmiotypo['.validate'], new RegExp(`length <= ${V.ORIO_STIGMIOTYPOU_VASIS}\\b`));
  assert.equal(V.kleidiEmail(' A.B@Ex.Gr '), 'a,b@ex,gr');
});

// ---------------- emulator ----------------
const HOST = await hostEmulator();
const NS = process.env.GCLOUD_PROJECT ? `${process.env.GCLOUD_PROJECT}-default-rtdb` : 'demo-elegxoi-default-rtdb';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid, email) => `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: uid, user_id: uid, email, email_verified: true, iat: 1, exp: 9999999999, aud: 'demo-elegxoi', iss: 'https://securetoken.google.com/demo-elegxoi', firebase: { sign_in_provider: 'google.com' } })}.`;
const ERGO = 'dokimi';
const MELOS = { uid: 'u-melos', email: 'melos@dokimi.example' }, ALLOS = { uid: 'u-allos', email: 'allos@dokimi.example' };
const DIAX = { uid: 'u-diax', email: 'diax@dokimi.example' }, XENOS = { uid: 'u-xenos', email: 'xenos@dokimi.example' };
const k = e => e.replaceAll('.', ',');
const G1 = '11111111-1111-4111-8111-111111111111', G2 = '22222222-2222-4222-8222-222222222222', C1 = '33333333-3333-4333-8333-333333333333';

async function kliisi(methodos, diadromi, soma, xristis = 'owner') {
  // owner = διαχειριστής του emulator (σπορά)· χρήστης = ανυπόγραφο JWT, που ο emulator δέχεται στο ?auth=
  const auth = xristis === 'owner' ? '' : `&auth=${token(xristis.uid, xristis.email)}`;
  const r = await fetch(`http://${HOST}/${diadromi}.json?ns=${NS}${auth}`, {
    method: methodos, headers: xristis === 'owner' ? { Authorization: 'Bearer owner' } : {}, body: soma === undefined ? undefined : JSON.stringify(soma),
  });
  return { ok: r.ok, status: r.status, timi: await r.json().catch(() => null) };
}
const eggrafi = (uid, katastasi = 'Ανοιχτό') => ({ json: '{"v":1}', katastasi, ypefthynos: 'Α', uid });
const sxolio = uid => ({ uid, syggrafeas: 'Μέλος', keimeno: 'Δες το δοκάρι.', imerominia: '2026-12-21T10:00:00.000Z' });

test('emulator: κανόνες θεμάτων', { skip: !HOST && 'χωρίς FIREBASE_DATABASE_EMULATOR_HOST' }, async t => {
  const r0 = await fetch(`http://${HOST}/.settings/rules.json?ns=${NS}`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: KANONES });
  assert.ok(r0.ok, await r0.text());
  const arxi = async () => {
    assert.ok((await kliisi('PUT', '', {
      epitrepomenoi: { [ERGO]: { [k(MELOS.email)]: true, [k(ALLOS.email)]: true, [k(DIAX.email)]: true } },
      diaxeiristes: { [k(DIAX.email)]: true },
    })).ok);
  };
  const T = `themata/${ERGO}`;

  await t.test('διαβάζει και γράφει μόνο όποιος έχει πρόσβαση στο έργο', async () => {
    await arxi();
    assert.equal((await kliisi('PUT', `${T}/${G1}`, eggrafi(XENOS.uid), XENOS)).ok, false);
    assert.equal((await kliisi('GET', T, undefined, XENOS)).ok, false);
    assert.equal((await kliisi('PUT', `${T}/${G1}`, eggrafi(MELOS.uid), MELOS)).ok, true);
    assert.equal((await kliisi('GET', T, undefined, MELOS)).ok, true);
    assert.equal((await kliisi('GET', `themata/allo`, undefined, MELOS)).ok, false, 'άλλο έργο');
  });

  await t.test('συγγραφέας θέματος = auth.uid· σχήμα και όρια', async () => {
    await arxi();
    assert.equal((await kliisi('PUT', `${T}/${G1}`, eggrafi(ALLOS.uid), MELOS)).ok, false, 'ξένο uid');
    assert.equal((await kliisi('PUT', `${T}/${G1}`, { ...eggrafi(MELOS.uid), allo: 1 }, MELOS)).ok, false, 'άγνωστο πεδίο');
    assert.equal((await kliisi('PUT', `${T}/oxi-guid`, eggrafi(MELOS.uid), MELOS)).ok, false, 'κλειδί όχι guid');
    assert.equal((await kliisi('PUT', `${T}/${G1}`, { ...eggrafi(MELOS.uid), json: 'x'.repeat(200_001) }, MELOS)).ok, false, 'json > όριο');
    assert.equal((await kliisi('PUT', `${T}/${G1}`, { ...eggrafi(MELOS.uid), stigmiotypo: 'data:image/png;base64,' + 'A'.repeat(300_000) }, MELOS)).ok, false, 'στιγμιότυπο > όριο');
    assert.equal((await kliisi('PUT', `${T}/${G1}`, { ...eggrafi(MELOS.uid), stigmiotypo: 'data:image/jpeg;base64,AAAA' }, MELOS)).ok, false, 'μόνο PNG');
    assert.equal((await kliisi('PUT', `${T}/${G1}`, { ...eggrafi(MELOS.uid), katastasi: 'Άλλη' }, MELOS)).ok, false, 'άγνωστη κατάσταση');
    assert.equal((await kliisi('PUT', `${T}/${G1}`, { ...eggrafi(MELOS.uid), sxolia: { [C1]: sxolio(ALLOS.uid) } }, MELOS)).ok, false, 'θέμα με έτοιμα σχόλια');
    assert.equal((await kliisi('PUT', `${T}/${G1}`, { ...eggrafi(MELOS.uid), stigmiotypo: 'data:image/png;base64,AAAA' }, MELOS)).ok, true);
    assert.equal((await kliisi('PUT', `${T}/${G1}`, eggrafi(MELOS.uid), MELOS)).ok, false, 'το θέμα δεν ξαναγράφεται ολόκληρο');
    assert.equal((await kliisi('PUT', `${T}/${G1}/json`, '{"v":2}', MELOS)).ok, false, 'το σώμα του θέματος δεν αλλάζει');
  });

  await t.test('κατάσταση / υπεύθυνος: όλα τα μέλη· «Κλειστό» ΜΟΝΟ ο διαχειριστής (και μόνο αυτός το ξανανοίγει)', async () => {
    await arxi();
    assert.ok((await kliisi('PUT', `${T}/${G1}`, eggrafi(MELOS.uid), MELOS)).ok);
    assert.equal((await kliisi('PATCH', `${T}/${G1}`, { katastasi: 'Σε εξέλιξη', ypefthynos: 'S' }, ALLOS)).ok, true, 'άλλο μέλος αλλάζει κατάσταση');
    assert.equal((await kliisi('PUT', `${T}/${G1}/ypefthynos`, 'Χ', ALLOS)).ok, false, 'άγνωστος υπεύθυνος');
    assert.equal((await kliisi('PUT', `${T}/${G1}/katastasi`, null, ALLOS)).ok, false, 'η κατάσταση δεν σβήνεται');
    assert.equal((await kliisi('PUT', `${T}/${G1}/katastasi`, 'Κλειστό', MELOS)).ok, false, 'ο συγγραφέας δεν κλείνει');
    assert.equal((await kliisi('PUT', `${T}/${G2}`, eggrafi(MELOS.uid, 'Κλειστό'), MELOS)).ok, false, 'ούτε νέο θέμα ως «Κλειστό»');
    assert.equal((await kliisi('PUT', `${T}/${G1}/katastasi`, 'Κλειστό', DIAX)).ok, true, 'ο διαχειριστής κλείνει');
    assert.equal((await kliisi('PUT', `${T}/${G1}/katastasi`, 'Ανοιχτό', MELOS)).ok, false, 'μέλος δεν ξανανοίγει κλειστό');
    assert.equal((await kliisi('PUT', `${T}/${G1}/ypefthynos`, 'Η/Μ', MELOS)).ok, true, 'ο υπεύθυνος αλλάζει και σε κλειστό');
    assert.equal((await kliisi('PUT', `${T}/${G1}/katastasi`, 'Ανοιχτό', DIAX)).ok, true, 'ο διαχειριστής ξανανοίγει');
    assert.equal((await kliisi('PUT', `${T}/${G2}/katastasi`, 'Ανοιχτό', MELOS)).ok, false, 'κατάσταση σε θέμα που δεν υπάρχει');
  });

  await t.test('σχόλια: συγγραφέας = auth.uid, κανείς δεν σβήνει ή αλλάζει ξένο σχόλιο', async () => {
    await arxi();
    assert.ok((await kliisi('PUT', `${T}/${G1}`, eggrafi(MELOS.uid), MELOS)).ok);
    assert.equal((await kliisi('PUT', `${T}/${G1}/sxolia/${C1}`, sxolio(MELOS.uid), ALLOS)).ok, false, 'σχόλιο με ξένο uid');
    assert.equal((await kliisi('PUT', `${T}/${G1}/sxolia/${C1}`, { ...sxolio(ALLOS.uid), keimeno: 'x'.repeat(4001) }, ALLOS)).ok, false, 'κείμενο > 4000');
    assert.equal((await kliisi('PUT', `${T}/${G2}/sxolia/${C1}`, sxolio(ALLOS.uid), ALLOS)).ok, false, 'σχόλιο σε θέμα που δεν υπάρχει');
    assert.equal((await kliisi('PATCH', `${T}/${G1}`, { [`sxolia/${C1}`]: sxolio(ALLOS.uid) }, ALLOS)).ok, true, 'μέλος σχολιάζει');
    assert.equal((await kliisi('PUT', `${T}/${G1}/sxolia/${C1}/keimeno`, 'άλλο', MELOS)).ok, false, 'ξένο σχόλιο δεν αλλάζει');
    assert.equal((await kliisi('PUT', `${T}/${G1}/sxolia/${C1}/keimeno`, 'άλλο', ALLOS)).ok, false, 'ούτε το δικό του (μόνο νέο σχόλιο)');
    assert.equal((await kliisi('DELETE', `${T}/${G1}/sxolia/${C1}`, undefined, MELOS)).ok, false, 'ξένο σχόλιο δεν σβήνεται');
    assert.equal((await kliisi('DELETE', `${T}/${G1}/sxolia/${C1}`, undefined, DIAX)).ok, false, 'ούτε από τον διαχειριστή');
    assert.equal((await kliisi('PATCH', `${T}/${G1}`, { katastasi: 'Προς έλεγχο' }, ALLOS)).ok, true, 'αλλαγή κατάστασης με σχόλια άλλου');
    assert.equal((await kliisi('DELETE', `${T}/${G1}`, undefined, MELOS)).ok, false, 'θέμα με σχόλια δεν σβήνεται (θα έσβηνε ξένα σχόλια)');
    assert.equal((await kliisi('DELETE', `${T}/${G1}/sxolia/${C1}`, undefined, ALLOS)).ok, true, 'ο συγγραφέας σβήνει το δικό του');
  });

  await t.test('διαγραφή θέματος: μόνο ο συγγραφέας του, κανείς άλλος (ούτε ο διαχειριστής)', async () => {
    await arxi();
    assert.ok((await kliisi('PUT', `${T}/${G1}`, eggrafi(MELOS.uid), MELOS)).ok);
    assert.equal((await kliisi('DELETE', `${T}/${G1}`, undefined, ALLOS)).ok, false);
    assert.equal((await kliisi('DELETE', `${T}/${G1}`, undefined, DIAX)).ok, false);
    assert.equal((await kliisi('DELETE', T, undefined, DIAX)).ok, false, 'ούτε όλος ο κόμβος του έργου');
    assert.equal((await kliisi('DELETE', `${T}/${G1}`, undefined, MELOS)).ok, true);
  });

  await t.test('φωτογραφίες θεμάτων (ΘΕΜ-01): ξένος, μη δημιουργός, ασυμφωνία μεγέθους, διαγραφή θέματος με φωτογραφίες', async () => {
    await arxi();
    const F1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', F2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const dedomena = 'data:image/jpeg;base64,' + 'A'.repeat(40);
    const foto = (uid, d = dedomena) => ({ uid, dedomena: d, megethos: d.length, imerominia: '2026-12-22T10:00:00.000Z' });
    const meta = (uid, d = dedomena) => ({ uid, megethos: d.length, imerominia: '2026-12-22T10:00:00.000Z' });
    const FOTO = `fotografies/${ERGO}/${G1}/${F1}`, META = `${T}/${G1}/fotografies/${F1}`;
    assert.equal((await kliisi('PUT', FOTO, foto(MELOS.uid), MELOS)).ok, false, 'φωτογραφία σε θέμα που δεν υπάρχει');
    assert.ok((await kliisi('PUT', `${T}/${G1}`, eggrafi(MELOS.uid), MELOS)).ok);
    assert.equal((await kliisi('PUT', FOTO, foto(MELOS.uid), XENOS)).ok, false, 'ξένος (χωρίς πρόσβαση στο έργο) δεν γράφει');
    assert.equal((await kliisi('GET', FOTO, undefined, XENOS)).ok, false, 'ξένος δεν διαβάζει');
    assert.equal((await kliisi('PUT', FOTO, foto(ALLOS.uid), MELOS)).ok, false, 'ξένο uid');
    assert.equal((await kliisi('PUT', FOTO, { ...foto(MELOS.uid), megethos: 5 }, MELOS)).ok, false, 'megethos ≠ μήκος δεδομένων');
    assert.equal((await kliisi('PUT', FOTO, foto(MELOS.uid, 'data:image/png;base64,' + 'A'.repeat(40)), MELOS)).ok, false, 'μόνο JPEG');
    assert.equal((await kliisi('PUT', FOTO, foto(MELOS.uid), MELOS)).ok, true, 'μέλος ανεβάζει');
    assert.equal((await kliisi('GET', FOTO, undefined, ALLOS)).ok, true, 'άλλο μέλος διαβάζει');
    assert.equal((await kliisi('PUT', META, meta(MELOS.uid, dedomena + 'B'), MELOS)).ok, false, 'ασυμφωνία megethos με το σώμα');
    assert.equal((await kliisi('PUT', META, meta(MELOS.uid), ALLOS)).ok, false, 'συσχέτιση στο όνομα άλλου uid');
    assert.equal((await kliisi('PUT', META, meta(MELOS.uid), MELOS)).ok, true, 'συσχέτιση με το θέμα');
    assert.equal((await kliisi('DELETE', FOTO, undefined, ALLOS)).ok, false, 'μη δημιουργός δεν σβήνει');
    assert.equal((await kliisi('DELETE', FOTO, undefined, DIAX)).ok, false, 'ούτε ο διαχειριστής');
    assert.equal((await kliisi('DELETE', `${T}/${G1}`, undefined, MELOS)).ok, false, 'θέμα με φωτογραφίες δεν σβήνεται');
    assert.equal((await kliisi('DELETE', META, undefined, ALLOS)).ok, false, 'μη δημιουργός δεν λύνει τη συσχέτιση');
    assert.equal((await kliisi('DELETE', META, undefined, MELOS)).ok, true);
    assert.equal((await kliisi('DELETE', FOTO, undefined, MELOS)).ok, true, 'ο δημιουργός σβήνει');
    assert.equal((await kliisi('DELETE', `${T}/${G1}`, undefined, MELOS)).ok, true, 'χωρίς φωτογραφίες σβήνεται');
    assert.equal((await kliisi('PUT', `fotografies/${ERGO}/${G2}/${F2}`, foto(MELOS.uid), MELOS)).ok, false, 'ούτε σε θέμα που διαγράφηκε');
  });

  await t.test('διαχειριστές: ο καθένας διαβάζει ΜΟΝΟ τη δική του εγγραφή, κανείς δεν γράφει από τη σελίδα', async () => {
    await arxi();
    assert.equal((await kliisi('GET', `diaxeiristes/${k(DIAX.email)}`, undefined, DIAX)).timi, true);
    assert.equal((await kliisi('GET', `diaxeiristes/${k(DIAX.email)}`, undefined, MELOS)).ok, false);
    assert.equal((await kliisi('PUT', `diaxeiristes/${k(MELOS.email)}`, true, MELOS)).ok, false);
    assert.equal((await kliisi('PUT', `epitrepomenoi/${ERGO}/${k(XENOS.email)}`, true, DIAX)).ok, false);
  });
});
