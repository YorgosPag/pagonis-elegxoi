// ΕΙΔΕ-01 «Είδε την έκδοση» (όπως το «Viewed by» του ACC / BIMcollab): καταγραφή μία φορά ανά χρήστη ανά έκδοση,
// ανάγνωση μόνο όταν ανοίγει το «Ομάδα», εμφάνιση στο κέλυφος με μεθόδους DOM. Μόνο ψεύτικα δεδομένα.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ANANEOSI_MS, RIZA, katagrapse, keimenoEpiskepsis, kleidiEkdosis, kleidiFylaka, paroxos, psevdonymo } from '../../public/episkepseis.js';
import { SIMEIOSI_EPISKEPSEON, kelyfos } from '../../public/kelyfos.js';

const sha = e => createHash('sha256').update(e).digest('hex');
const ERGO = 'dokimi';

/** Ψεύτικη βάση: δέντρο στη μνήμη· set αρνείται όταν ο κόμβος υπάρχει (όπως ο κανόνας !data.exists()). */
function pseytikiVasi(arxiko = {}) {
  const dentro = structuredClone(arxiko), kliseis = { set: [], get: [] };
  const vres = p => p.split('/').reduce((o, k) => (o == null ? undefined : o[k]), dentro);
  return {
    dentro, kliseis,
    fb: {
      ref: p => p,
      serverTimestamp: () => ({ '.sv': 'timestamp' }),
      async set(p, v) {
        kliseis.set.push(p);
        if (vres(p) !== undefined) throw Object.assign(new Error('PERMISSION_DENIED'), { code: 'PERMISSION_DENIED' });
        const k = p.split('/'), teleytaio = k.pop();
        const goneas = k.reduce((o, x) => (o[x] ??= {}), dentro);
        goneas[teleytaio] = { ...v, t: v.t?.['.sv'] ? 1797830400000 : v.t };
      },
      async get(p) { kliseis.get.push(p); const v = vres(p); return { exists: () => v !== undefined, val: () => v ?? null }; },
    },
  };
}
const apothiki = () => { const m = new Map(); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('κλειδί έκδοσης: τελείες → παύλες· μόνο αριθμοί', () => {
  assert.equal(kleidiEkdosis('45.22.0'), '45-22-0');
  assert.equal(kleidiEkdosis(' 45.22 '), '45-22');
  for (const v of ['', null, '45', '45.22.0.1', '45.x', '../45', '45.22.0 ']) assert.equal(kleidiEkdosis(v) === null, v !== '45.22.0 ', String(v));
});

test('ψευδώνυμο: SHA-256 του email σε μικρά γράμματα (ούτε email ούτε όνομα στη βάση)', async () => {
  assert.equal(await psevdonymo(' Melos@Example.COM '), sha('melos@example.com'));
  assert.equal(await psevdonymo(''), null);
  assert.equal(await psevdonymo('a@b.gr', null), null, 'χωρίς crypto.subtle');
});

test('καταγραφή: μία εγγραφή { t, ekdosi, m } στο episkepseis/<έργο>/<έκδοση>/<uid>, μία φορά', async () => {
  const v = pseytikiVasi(), a = apothiki();
  const xristis = { uid: 'u1', email: 'Melos@Example.com', displayName: 'Να ΜΗ γραφτεί' };
  assert.equal(await katagrapse({ fb: v.fb, ergo: ERGO, ekdosi: '45.22.0', xristis, apothiki: a }), 'grafike');
  assert.deepEqual(v.dentro, { [RIZA]: { [ERGO]: { '45-22-0': { u1: { t: 1797830400000, ekdosi: '45.22.0', m: sha('melos@example.com') } } } } });
  assert.doesNotMatch(JSON.stringify(v.dentro), /@|Να ΜΗ/, 'κανένα email ή όνομα');
  assert.ok(a.m.has(kleidiFylaka(ERGO, '45-22-0', 'u1')));
  assert.equal(await katagrapse({ fb: v.fb, ergo: ERGO, ekdosi: '45.22.0', xristis, apothiki: a }), 'idi');
  assert.equal(v.kliseis.set.length, 1, 'ο φύλακας γλιτώνει τη δεύτερη εγγραφή');
  // άλλη συσκευή (χωρίς φύλακα): η βάση αρνείται σιωπηλά
  assert.equal(await katagrapse({ fb: v.fb, ergo: ERGO, ekdosi: '45.22.0', xristis, apothiki: apothiki() }), 'arnithike');
  // νέα έκδοση: νέα εγγραφή
  assert.equal(await katagrapse({ fb: v.fb, ergo: ERGO, ekdosi: '45.23.0', xristis, apothiki: a }), 'grafike');
  assert.deepEqual(Object.keys(v.dentro[RIZA][ERGO]), ['45-22-0', '45-23-0']);
});

test('καταγραφή: ανώνυμος, χωρίς έκδοση ή χωρίς email → τίποτα· χαλασμένο localStorage δεν σταματά τίποτα', async () => {
  const v = pseytikiVasi();
  assert.equal(await katagrapse({ fb: v.fb, ergo: ERGO, ekdosi: '45.22.0', xristis: null }), 'tipota');
  assert.equal(await katagrapse({ fb: v.fb, ergo: ERGO, ekdosi: undefined, xristis: { uid: 'u1', email: 'a@b.gr' } }), 'tipota');
  assert.equal(await katagrapse({ fb: v.fb, ergo: ERGO, ekdosi: '45.22.0', xristis: { uid: 'u1' } }), 'tipota');
  assert.equal(v.kliseis.set.length, 0);
  const xalasmeno = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceeded'); } };
  assert.equal(await katagrapse({ fb: v.fb, ergo: ERGO, ekdosi: '45.22.0', xristis: { uid: 'u1', email: 'a@b.gr' }, apothiki: xalasmeno }), 'grafike');
});

test('πάροχος: διαβάζει ΜΟΝΟ τον κόμβο της τρέχουσας έκδοσης, το πολύ μία φορά ανά ANANEOSI_MS', async () => {
  const v = pseytikiVasi({ [RIZA]: { [ERGO]: {
    '45-22-0': { u1: { t: Date.UTC(2026, 11, 21, 13, 10), ekdosi: '45.22.0', m: sha('a@example.com') }, kako: { t: 'x', m: 'oxi' } },
    '45-21-0': { u2: { t: 1, ekdosi: '45.21.0', m: sha('b@example.com') } },
  } } });
  let tora = 0;
  const p = paroxos({ fb: v.fb, ergo: ERGO, ekdosi: '45.22.0', tora: () => tora });
  assert.equal(v.kliseis.get.length, 0, 'τίποτα πριν ανοίξει το αναδυόμενο');
  const ana = await p(['A@Example.com ', 'b@example.com', '', 'b@example.com']);
  assert.deepEqual([...ana], [
    ['a@example.com', '✓ είδε την 45.22.0 · 21/12 15:10'],   // ώρα Ελλάδας
    ['b@example.com', 'δεν την έχει δει ακόμα'],             // είδε μόνο την προηγούμενη
  ]);
  assert.deepEqual(v.kliseis.get, [`${RIZA}/${ERGO}/45-22-0`]);
  await p(['a@example.com']); assert.equal(v.kliseis.get.length, 1, 'μέσα στο ANANEOSI_MS: από τη μνήμη');
  tora = ANANEOSI_MS; await p(['a@example.com']); assert.equal(v.kliseis.get.length, 2);
  assert.equal(paroxos({ fb: v.fb, ergo: ERGO, ekdosi: 'x' }), null, 'άκυρη έκδοση: κανένας πάροχος');
  assert.equal(keimenoEpiskepsis('45.22.0', undefined), 'δεν την έχει δει ακόμα');
});

// ---------- εμφάνιση στο κέλυφος (ελάχιστο ψεύτικο DOM, όπως στο kelyfos.test.mjs) ----------
function pseytikoEggrafo(defaultView) {
  const doc = {
    defaultView,
    createElement(tag) {
      const e = {
        tagName: tag.toUpperCase(), ownerDocument: doc, children: [], attrs: {}, dataset: {}, akroates: {}, className: '', textContent: '', hidden: false,
        classList: { add: (...k) => { e.className = [...new Set([...e.className.split(' ').filter(Boolean), ...k])].join(' '); } },
        setAttribute(k, v) { e.attrs[k] = String(v); }, getAttribute(k) { return e.attrs[k] ?? null; },
        append(...c) { e.children.push(...c); }, replaceChildren() { e.children = []; }, addEventListener(t, f) { e.akroates[t] = f; },
        contains: () => false,
      };
      return e;
    },
    addEventListener() {},
  };
  return doc;
}
const OMADA = [{ onoma: 'Α. Παπά', email: 'a@example.com' }, { onoma: 'Β. Νίκου', email: 'b@example.com' }, { onoma: 'Χωρίς email' }];
const perimene = () => new Promise(r => setTimeout(r, 0));

test('κέλυφος: «είδε την έκδοση» δίπλα σε κάθε μέλος + σημείωση, ΜΟΝΟ όταν ανοίγει το «Ομάδα»', async () => {
  const kliseis = [];
  const episkepseis = async emails => { kliseis.push(emails); return new Map([['a@example.com', '✓ είδε την 45.22.0 · 21/12 15:10'], ['b@example.com', 'δεν την έχει δει ακόμα']]); };
  const doc = pseytikoEggrafo(), h = doc.createElement('header');
  kelyfos(h, { selida: 'elegxoi', omada: OMADA, episkepseis });
  const [koumpi, panel] = h.children[2].children.slice(1);
  assert.equal(kliseis.length, 0, 'τίποτα πριν ανοίξει');
  assert.equal(panel.children.length, 3);
  koumpi.akroates.click(); await perimene();
  assert.deepEqual(kliseis, [['a@example.com', 'b@example.com']], 'μόνο μέλη με email');
  const eide = li => li.children[1].children.find(x => x.className.startsWith('k-pop-eide'));
  assert.deepEqual(panel.children.slice(0, 3).map(li => eide(li) && [eide(li).className, eide(li).textContent]), [
    ['k-pop-eide k-pop-eide--nai', '✓ είδε την 45.22.0 · 21/12 15:10'], ['k-pop-eide', 'δεν την έχει δει ακόμα'], undefined]);
  const s = panel.children[3];
  assert.deepEqual([s.tagName, s.className, s.textContent, s.attrs.role], ['LI', 'k-pop-simeiosi', SIMEIOSI_EPISKEPSEON, 'note']);
  // κλείσιμο + ξανά άνοιγμα: καμία διπλή γραμμή
  koumpi.akroates.click(); koumpi.akroates.click(); await perimene();
  assert.equal(panel.children.length, 4);
  assert.equal(panel.children[0].children[1].children.filter(x => x.className.startsWith('k-pop-eide')).length, 1);
});

test('κέλυφος: ο πάροχος και από το ELEGXOI3D.episkepseis (fortotis.js)· χωρίς πάροχο ή σε σφάλμα: τίποτα', async () => {
  let n = 0;
  const doc = pseytikoEggrafo({ ELEGXOI3D: { episkepseis: async () => { n++; return new Map([['a@example.com', 'δεν την έχει δει ακόμα']]); } } });
  const h = doc.createElement('header');
  kelyfos(h, { selida: 'elegxoi', omada: OMADA });
  h.children[2].children[1].akroates.click(); await perimene();
  assert.equal(n, 1);
  const d2 = pseytikoEggrafo(), h2 = d2.createElement('header');
  kelyfos(h2, { selida: 'elegxoi', omada: OMADA });
  h2.children[2].children[1].akroates.click(); await perimene();
  assert.equal(h2.children[2].children[2].children.length, 3, 'χωρίς πάροχο: ούτε σημείωση');
  const d3 = pseytikoEggrafo(), h3 = d3.createElement('header'), warn = console.warn;
  console.warn = () => {};
  try {
    kelyfos(h3, { selida: 'elegxoi', omada: OMADA, episkepseis: async () => { throw new Error('PERMISSION_DENIED'); } });
    h3.children[2].children[1].akroates.click(); await perimene();
  } finally { console.warn = warn; }
  assert.equal(h3.children[2].children[2].children[0].children[1].children.some(x => x.className.startsWith('k-pop-eide')), false);
});

test('κώδικας: μόνο μέθοδοι DOM· ο φορτωτής καταγράφει μετά την εκκίνηση, με ώρα διακομιστή', () => {
  const kel = readFileSync(new URL('../../public/kelyfos.js', import.meta.url), 'utf8');
  const epi = readFileSync(new URL('../../public/episkepseis.js', import.meta.url), 'utf8');
  const fort = readFileSync(new URL('../../public/fortotis.js', import.meta.url), 'utf8');
  for (const k of [kel, epi]) assert.doesNotMatch(k, /\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\(/);
  assert.match(fort, /import \{ katagrapse, paroxos \} from '\.\/episkepseis\.js'/);
  assert.match(fort, /serverTimestamp/);
  assert.ok(fort.indexOf('const E = await xekina(') < fort.indexOf('episkepsi(db, xristis, E?.ekdosi?.v)'));
});
