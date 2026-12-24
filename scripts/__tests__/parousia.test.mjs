// ΠΑΡΟΥΣΙΑ-01 (#549) «Συνδεδεμένος τώρα» (Firebase presence: .info/connected + onDisconnect): δήλωση παρουσίας,
// πάροχος για το «Ομάδα» (ακρόαση μόνο όσο είναι ανοιχτό) και η πράσινη τελεία στο κέλυφος. Μόνο ψεύτικα δεδομένα.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { RIZA, dilose, mesaTora, paroxos } from '../../public/parousia.js';
import { kelyfos } from '../../public/kelyfos.js';

const sha = e => createHash('sha256').update(e).digest('hex');
const ERGO = 'dokimi';
const perimene = () => new Promise(r => setTimeout(r, 0));
/** ΤΕΣΤ-ΣΤΑΘ-02 (#673): ο πάροχος ξεκινά την ακρόαση αφού βγουν τα ψευδώνυμα (crypto.subtle, ασύγχρονο: δεν τελειώνει
 *  πάντα σε ένα setTimeout 0). Αναμονή σε συνθήκη, γύρο-γύρο στην ουρά, με όριο και σαφές μήνυμα· όχι σταθερός χρόνος. */
async function perimeneOti(synthiki, ti, orio = 5_000) {
  for (const telos = Date.now() + orio; !synthiki();) {
    if (Date.now() > telos) throw new Error(`δεν έγινε σε ${orio} ms: ${ti}`);
    await perimene();
  }
}

/** Ψεύτικο fb: καταγράφει κάθε κλήση· onValue κρατά τους ακροατές ανά διαδρομή και επιστρέφει τη συνάρτηση «off». */
function pseytikoFb() {
  const k = { set: [], push: [], onDisconnect: [], off: [] }, akroates = new Map();
  let n = 0;
  const fb = {
    ref: p => p,
    serverTimestamp: () => ({ '.sv': 'timestamp' }),
    push: r => { const p = `${r}/-syndesi${++n}`; k.push.push(p); return p; },
    onDisconnect: r => ({ remove: async () => { k.onDisconnect.push(r); } }),
    async set(r, v) { k.set.push([r, v]); },
    onValue(r, cb) {
      if (!akroates.has(r)) akroates.set(r, new Set());
      akroates.get(r).add(cb);
      return () => { k.off.push(r); akroates.get(r).delete(cb); };
    },
  };
  const steile = (r, v) => { for (const cb of akroates.get(r) ?? []) cb({ val: () => v }); };
  return { fb, k, akroates, steile };
}

test('δήλωση: σε κάθε σύνδεση onDisconnect().remove() ΠΡΩΤΑ και μετά set({ m, t }) σε νέο υποκλειδί σύνδεσης', async () => {
  const { fb, k, steile } = pseytikoFb();
  const seira = [];
  const onD = fb.onDisconnect, set = fb.set;
  fb.onDisconnect = r => ({ remove: async () => { seira.push('onDisconnect'); await onD(r).remove(); } });
  fb.set = async (r, v) => { seira.push('set'); await set(r, v); };
  const xristis = { uid: 'u1', email: ' Melos@Example.com ', displayName: 'Να ΜΗ γραφτεί' };
  const stamata = await dilose({ fb, ergo: ERGO, xristis });
  assert.equal(typeof stamata, 'function');
  assert.equal(k.set.length, 0, 'τίποτα πριν από το .info/connected');
  steile('.info/connected', false); await perimene();
  assert.equal(k.set.length, 0, 'αποσυνδεδεμένος: τίποτα');
  steile('.info/connected', true); await perimene();
  assert.deepEqual(k.push, [`${RIZA}/${ERGO}/u1/-syndesi1`]);
  assert.deepEqual(k.onDisconnect, [`${RIZA}/${ERGO}/u1/-syndesi1`]);
  assert.deepEqual(k.set, [[`${RIZA}/${ERGO}/u1/-syndesi1`, { m: sha('melos@example.com'), t: { '.sv': 'timestamp' } }]]);
  assert.deepEqual(seira, ['onDisconnect', 'set']);
  assert.doesNotMatch(JSON.stringify(k.set), /@|Να ΜΗ/, 'κανένα email ή όνομα');
  // επανασύνδεση (π.χ. χάθηκε το δίκτυο): νέα σύνδεση, νέο onDisconnect
  steile('.info/connected', true); await perimene();
  assert.equal(k.set.length, 2);
  assert.equal(k.onDisconnect.at(-1), `${RIZA}/${ERGO}/u1/-syndesi2`);
  stamata();
  assert.deepEqual(k.off, ['.info/connected']);
});

test('δήλωση: ανώνυμος / χωρίς email / χωρίς έργο = τίποτα· σφάλμα εγγραφής σιωπηλά στο sfalma', async () => {
  for (const o of [{ xristis: null }, { xristis: { uid: '', email: 'a@b.gr' } }, { xristis: { uid: 'u1' } }, { xristis: { uid: 'u1', email: 'a@b.gr' }, ergo: '' }]) {
    const { fb, k, akroates } = pseytikoFb();
    assert.equal(await dilose({ fb, ergo: ERGO, ...o }), null, JSON.stringify(o));
    assert.equal(akroates.size, 0);
    assert.equal(k.set.length, 0);
  }
  const { fb, steile } = pseytikoFb(), sfalmata = [];
  fb.set = async () => { throw new Error('PERMISSION_DENIED'); };
  await dilose({ fb, ergo: ERGO, xristis: { uid: 'u1', email: 'a@b.gr' }, sfalma: e => sfalmata.push(e.message) });
  steile('.info/connected', true); await perimene();
  assert.deepEqual(sfalmata, ['PERMISSION_DENIED']);
});

test('mesaTora: τα ψευδώνυμα όλων των συνδέσεων· άκυρες εγγραφές αγνοούνται', () => {
  const a = sha('a@example.com'), b = sha('b@example.com');
  assert.deepEqual([...mesaTora({ u1: { s1: { m: a, t: 1 }, s2: { m: a, t: 2 } }, u2: { s1: { m: b, t: 1 } }, u3: { s1: { m: 'a@example.com' } }, u4: 5 })].sort(), [a, b].sort());
  assert.equal(mesaTora(null).size, 0);
});

test('πάροχος: ακρόαση του parousia/<έργο> μόνο μετά την κλήση, σωστή αντιστοίχιση email → μέσα, off στο σταμάτημα', async () => {
  const { fb, k, akroates, steile } = pseytikoFb();
  const p = paroxos({ fb, ergo: ERGO });
  assert.equal(akroates.size, 0, 'τίποτα πριν ανοίξει το «Ομάδα»');
  const lipseis = [];
  const stamata = p(['A@Example.com', 'b@example.com', '', 'a@example.com'], ana => lipseis.push(Object.fromEntries(ana)));
  await perimeneOti(() => akroates.size > 0, 'η ακρόαση ξεκίνησε μετά τα ψευδώνυμα');
  assert.deepEqual([...akroates.keys()], [`${RIZA}/${ERGO}`]);
  steile(`${RIZA}/${ERGO}`, { u1: { s1: { m: sha('a@example.com'), t: 1 } } });
  steile(`${RIZA}/${ERGO}`, { u2: { s1: { m: sha('b@example.com'), t: 1 } } });
  steile(`${RIZA}/${ERGO}`, null);
  assert.deepEqual(lipseis, [
    { 'a@example.com': true, 'b@example.com': false },
    { 'a@example.com': false, 'b@example.com': true },
    { 'a@example.com': false, 'b@example.com': false },
  ]);
  stamata();
  assert.deepEqual(k.off, [`${RIZA}/${ERGO}`]);
  steile(`${RIZA}/${ERGO}`, { u1: { s1: { m: sha('a@example.com'), t: 1 } } });
  assert.equal(lipseis.length, 3, 'μετά το off καμία ενημέρωση');
  // σταμάτημα πριν προλάβει να ξεκινήσει η ακρόαση: καμία ακρόαση. Μάρτυρας: ίδια κλήση χωρίς σταμάτημα· όταν αυτός
  // ακούει, τα ψευδώνυμα έχουν βγει και για τον πρώτο, άρα το «καμία ακρόαση» μετρά πραγματικά.
  const v2 = pseytikoFb(), martyras = pseytikoFb();
  paroxos({ fb: v2.fb, ergo: ERGO })(['a@example.com'], () => {})();
  const stamataMartyra = paroxos({ fb: martyras.fb, ergo: ERGO })(['a@example.com'], () => {});
  await perimeneOti(() => martyras.akroates.size > 0, 'ο μάρτυρας άρχισε ακρόαση');
  await perimene();
  assert.equal(v2.akroates.size, 0);
  stamataMartyra();
  assert.equal(paroxos({ fb, ergo: '' }), null);
});

// ---------- κέλυφος (ελάχιστο ψεύτικο DOM, όπως στο episkepseis.test.mjs) ----------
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
const OMADA = [{ onoma: 'Α. Παπά', email: 'a@example.com' }, { onoma: 'Β. Νίκου', email: 'B@example.com' }, { onoma: 'Χωρίς email' }];

test('κέλυφος: πράσινη τελεία «συνδεδεμένος τώρα» ζωντανά, ακρόαση ΜΟΝΟ όσο είναι ανοιχτό το «Ομάδα»', async () => {
  const anoigmata = [], kleisimata = [];
  let enimerose = null;
  const parousia = (emails, cb) => { anoigmata.push(emails); enimerose = cb; return () => kleisimata.push(1); };
  const doc = pseytikoEggrafo(), h = doc.createElement('header');
  kelyfos(h, { selida: 'elegxoi', omada: OMADA, parousia });
  const [koumpi, panel] = h.children[2].children.slice(1);
  assert.equal(anoigmata.length, 0, 'τίποτα πριν ανοίξει');
  koumpi.akroates.click();
  assert.deepEqual(anoigmata, [['a@example.com', 'B@example.com']], 'μόνο μέλη με email');
  const teleia = li => li.children[1].children[0].children.find(x => x.className === 'k-pop-parousia');
  enimerose(new Map([['a@example.com', true], ['b@example.com', false]]));
  const t = teleia(panel.children[0]);
  assert.deepEqual([t.tagName, t.attrs.role, t.attrs['aria-label'], t.hidden], ['SPAN', 'img', 'συνδεδεμένος τώρα', false]);
  assert.equal(teleia(panel.children[1]), undefined, 'όποιος δεν είναι μέσα: τίποτα');
  // φεύγει ο Α, μπαίνει ο Β: αμέσως, χωρίς ανανέωση
  enimerose(new Map([['a@example.com', false], ['b@example.com', true]]));
  assert.equal(teleia(panel.children[0]).hidden, true);
  assert.equal(teleia(panel.children[1]).hidden, false);
  enimerose(new Map([['a@example.com', true], ['b@example.com', true]]));
  assert.equal(panel.children[0].children[1].children[0].children.length, 1, 'καμία διπλή τελεία');
  // κλείσιμο: off· ξανά άνοιγμα: νέα ακρόαση
  koumpi.akroates.click();
  assert.equal(kleisimata.length, 1);
  koumpi.akroates.click();
  assert.equal(anoigmata.length, 2);
  panel.akroates.keydown({ key: 'Escape' });
  assert.equal(kleisimata.length, 2, 'και με Esc');
});

test('κέλυφος: πάροχος και από το ELEGXOI3D.parousia (fortotis.js)· χωρίς πάροχο ή σε σφάλμα: τίποτα', async () => {
  let n = 0;
  const doc = pseytikoEggrafo({ ELEGXOI3D: { parousia: () => { n++; return () => {}; } } });
  const h = doc.createElement('header');
  kelyfos(h, { selida: 'elegxoi', omada: OMADA });
  h.children[2].children[1].akroates.click();
  assert.equal(n, 1);
  const d2 = pseytikoEggrafo(), h2 = d2.createElement('header');
  kelyfos(h2, { selida: 'elegxoi', omada: OMADA });
  h2.children[2].children[1].akroates.click(); h2.children[2].children[1].akroates.click();
  const d3 = pseytikoEggrafo(), h3 = d3.createElement('header'), warn = console.warn;
  console.warn = () => {};
  try {
    kelyfos(h3, { selida: 'elegxoi', omada: OMADA, parousia: () => { throw new Error('PERMISSION_DENIED'); } });
    h3.children[2].children[1].akroates.click(); h3.children[2].children[1].akroates.click();
  } finally { console.warn = warn; }
  assert.equal(h3.children[2].children[2].children[0].children[1].children[0].children.length, 0);
});

test('κώδικας: μόνο μέθοδοι DOM· ο φορτωτής δηλώνει την παρουσία μετά την εκκίνηση, με presence της Firebase', () => {
  const kel = readFileSync(new URL('../../public/kelyfos.js', import.meta.url), 'utf8');
  const par = readFileSync(new URL('../../public/parousia.js', import.meta.url), 'utf8');
  const fort = readFileSync(new URL('../../public/fortotis.js', import.meta.url), 'utf8');
  for (const k of [kel, par]) assert.doesNotMatch(k, /\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\(/);
  assert.doesNotMatch(par, /\bwindow\.|globalThis\.[A-Z]/, 'καμία καθολική μεταβλητή');
  assert.match(fort, /import \{ dilose, paroxos as paroxosParousias \} from '\.\/parousia\.js'/);
  assert.match(fort, /\bpush, onDisconnect \} from 'https:\/\/www\.gstatic\.com\/firebasejs\/[0-9.]+\/firebase-database\.js'/);
  assert.match(par, /'\.info\/connected'/);
  assert.ok(fort.indexOf('const E = xekina(') < fort.indexOf('try { parousia(db, xristis)'));
});
