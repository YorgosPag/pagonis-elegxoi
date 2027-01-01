// Χρόνος μελών (ADR-0043): μέτρηση ορατού χρόνου, δύο καρτέλες, διάλειμμα, άρνηση της βάσης, κείμενα και γραμμή στο «Ομάδα».
// Ψεύτικη βάση με τις ίδιες συναλλαγές· ο χρόνος προχωρά με το χέρι. Μόνο φτιαχτά στοιχεία.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PARAMETROI_XRONOU, RIZA, diarkeia, epomeni, keimenoXronou, metra, paroxos, pote } from '../../public/xronos_melon.js';
import { kelyfos } from '../../public/kelyfos.js';

const sha = e => createHash('sha256').update(e).digest('hex');
const ERGO = 'dokimi', MELOS = { uid: 'u1', email: ' Melos@Example.com ', displayName: 'Να ΜΗ γραφτεί' };
const THESI = `${RIZA}/${ERGO}/u1`, ARXI = Date.parse('2026-12-28T10:00:00Z');
const ANASA = async () => { for (let i = 0; i < 5; i++) await new Promise(r => setImmediate(r)); };

/** Μία βάση και ένα ρολόι για όσες καρτέλες ανοίξουν. */
function kosmos({ arneitai = false, arneitaiEggrafi = false } = {}) {
  const k = { tora: ARXI, vasi: {}, eggrafes: 0, prospatheies: 0, akroaseis: 0, karteles: [] };
  const fb = {
    ref: p => p,
    serverTimestamp: () => 'TORA',
    get: async p => ({ val: () => (p === `${RIZA}/${ERGO}` ? Object.fromEntries(Object.entries(k.vasi).map(([d, v]) => [d.split('/').at(-1), v])) : null) }),
    onValue(p, cb, sfalma) {
      k.akroaseis++;
      queueMicrotask(() => (arneitai && p === THESI ? sfalma(new Error('permission_denied')) : cb({ val: () => (p === THESI ? k.vasi[p] ?? null : 0) })));
      return () => { k.akroaseis--; };
    },
    async runTransaction(p, f) {
      k.prospatheies++;
      if (arneitaiEggrafi) throw new Error('permission_denied');
      const v = f(k.vasi[p] ?? null);
      if (v === undefined) return { committed: false };
      k.vasi[p] = Object.fromEntries(Object.entries(v).map(([n, x]) => [n, x === 'TORA' ? k.tora : x]));
      k.eggrafes++;
      return { committed: true };
    },
  };
  k.fb = fb;
  k.anoixe = async ({ fainetai = true, xristis = MELOS } = {}) => {
    const s = { f: null, xron: new Map(), n: 0, sfalmata: [] };
    s.doc = { visibilityState: fainetai ? 'visible' : 'hidden', addEventListener: (_, f) => { s.f = f; }, removeEventListener: () => { s.f = null; } };
    s.orato = async v => { s.doc.visibilityState = v ? 'visible' : 'hidden'; s.f?.(); await ANASA(); };
    s.stamata = await metra({ fb, ergo: ERGO, xristis, doc: s.doc, rologi: () => k.tora, tora: () => k.tora, sfalma: e => s.sfalmata.push(e.message),
      xronometra: { vale: (f, ms) => { s.xron.set(++s.n, { f, ms, epomeno: k.tora + ms }); return s.n; }, vgale: id => s.xron.delete(id) } });
    k.karteles.push(s);
    await ANASA();
    return s;
  };
  /** Προχωρά το ρολόι ανά δευτερόλεπτο και χτυπά τους χρονομετρητές όλων των καρτελών. */
  k.perna = async sek => {
    for (let i = 0; i < sek; i++) {
      k.tora += 1000;
      for (const s of k.karteles) for (const x of s.xron.values()) if (k.tora >= x.epomeno) { x.epomeno += x.ms; x.f(); await ANASA(); }
    }
  };
  return k;
}

test('είσοδος: εγγραφή αμέσως, μετά μία το λεπτό, μόνο ψευδώνυμο και αριθμοί', async () => {
  const k = kosmos();
  await k.anoixe();
  assert.deepEqual(k.vasi[THESI], { m: sha('melos@example.com'), t: ARXI, eisodos: ARXI, episkepsi: 0, synolo: 0 });
  await k.perna(600);
  assert.equal(k.vasi[THESI].synolo, 600);
  assert.equal(k.vasi[THESI].episkepsi, 600);
  assert.equal(k.vasi[THESI].eisodos, ARXI);
  assert.equal(k.eggrafes, 11, 'μία στην είσοδο και μία το λεπτό');
  assert.doesNotMatch(JSON.stringify(k.vasi), /@|Να ΜΗ/);
  assert.ok(JSON.stringify(k.vasi[THESI]).length < 200, 'μικρή εγγραφή: το κόστος στο ADR-0043');
});

test('κρυμμένη καρτέλα: δεν μετρά και δεν γράφει· ό,τι έμεινε γράφεται όταν κρύβεται', async () => {
  const k = kosmos(), s = await k.anoixe();
  await k.perna(90);
  await s.orato(false);
  assert.equal(k.vasi[THESI].synolo, 90);
  const e = k.eggrafes;
  await k.perna(600);
  assert.deepEqual([k.vasi[THESI].synolo, k.eggrafes], [90, e]);
  await s.orato(true);
  await k.perna(60);
  assert.deepEqual([k.vasi[THESI].synolo, k.vasi[THESI].eisodos], [150, ARXI], 'μικρό διάλειμμα: ίδια επίσκεψη');
  // καρτέλα που άνοιξε στο παρασκήνιο: τίποτα ώσπου να φανεί
  const k2 = kosmos();
  await k2.anoixe({ fainetai: false });
  await k2.perna(300);
  assert.equal(k2.prospatheies, 0);
});

test('γρήγορες εναλλαγές καρτέλας δεν γεμίζουν τη βάση με εγγραφές', async () => {
  const k = kosmos(), s = await k.anoixe();
  for (let i = 0; i < 20; i++) { await k.perna(2); await s.orato(false); await s.orato(true); }
  assert.ok(k.eggrafes <= 21, `${k.eggrafes}`);
  assert.ok(k.vasi[THESI].synolo >= 35 && k.vasi[THESI].synolo <= 40, `${k.vasi[THESI].synolo}`);
});

test('δύο ορατές καρτέλες ή συσκευές μαζί: ο χρόνος μετρά μία φορά', async () => {
  const k = kosmos();
  await k.anoixe();
  await k.perna(25);
  await k.anoixe();
  await k.perna(575);
  assert.ok(k.vasi[THESI].synolo <= 600 && k.vasi[THESI].synolo >= 570, `${k.vasi[THESI].synolo}`);
});

test('διάλειμμα πάνω από μισή ώρα: νέα επίσκεψη, το σύνολο μένει', async () => {
  const k = kosmos(), s = await k.anoixe();
  await k.perna(120);
  await s.orato(false);
  k.tora += PARAMETROI_XRONOU.kenoMs;
  const nea = k.tora;
  await s.orato(true);
  assert.deepEqual([k.vasi[THESI].eisodos, k.vasi[THESI].episkepsi, k.vasi[THESI].synolo], [nea, 0, 120]);
  await k.perna(60);
  assert.deepEqual([k.vasi[THESI].episkepsi, k.vasi[THESI].synolo], [60, 180]);
});

test('υπολογιστής που κοιμήθηκε με ορατή καρτέλα: ο ύπνος δεν μετρά', async () => {
  const k = kosmos();
  await k.anoixe();
  await k.perna(60);
  k.tora += 20 * 60_000;
  await k.perna(1);
  assert.ok(k.vasi[THESI].synolo <= 60 + 90, `${k.vasi[THESI].synolo}`);
});

test('χωρίς τους κανόνες: καμία εγγραφή, κανένα σφάλμα προς τη σελίδα, όλα σταματούν', async () => {
  const k = kosmos({ arneitai: true }), s = await k.anoixe();
  await k.perna(300);
  assert.equal(k.prospatheies, 0);
  assert.deepEqual([s.sfalmata.length, s.f, s.xron.size, k.akroaseis], [1, null, 0, 0]);
  // διαβάζει αλλά δεν γράφει: λίγες προσπάθειες και μετά σταματά
  const k2 = kosmos({ arneitaiEggrafi: true });
  await k2.anoixe();
  await k2.perna(1200);
  assert.equal(k2.prospatheies, PARAMETROI_XRONOU.arniseis);
});

test('ανώνυμος, χωρίς email ή χωρίς έργο: τίποτα· το σταμάτημα κλείνει ακροάσεις και χρονομετρητή', async () => {
  const k = kosmos();
  for (const xristis of [null, { uid: 'u1' }, { uid: '', email: 'a@example.com' }]) assert.equal((await k.anoixe({ xristis })).stamata, null);
  assert.equal(await metra({ fb: k.fb, ergo: '', xristis: MELOS, doc: {} }), null);
  assert.equal(k.akroaseis, 0);
  const s = await k.anoixe();
  s.stamata();
  assert.deepEqual([k.akroaseis, s.xron.size], [0, 0]);
});

test('epomeni: ποτέ πάνω από τον χρόνο που πέρασε ή το όριο ανά εγγραφή', () => {
  const prin = { t: 0, eisodos: 0, episkepsi: 10, synolo: 100 }, o = { m: 'x', ora: 'T' };
  assert.equal(epomeni(prin, { ...o, tora: 30_000, deyt: 60 }).synolo, 130);
  assert.equal(epomeni(prin, { ...o, tora: 1_000_000, deyt: 5000 }).synolo, 100 + PARAMETROI_XRONOU.megistoS);
  assert.equal(epomeni(prin, { ...o, tora: 900, deyt: 60 }), undefined);
  assert.equal(epomeni(prin, { ...o, tora: -5000, deyt: 60 }), undefined, 'ρολόι πίσω από τον διακομιστή');
});

test('κείμενα: διάρκεια, σήμερα, χθες, ημερομηνία, σε ώρα Ελλάδας', () => {
  assert.deepEqual([0, 59, 60, 2100, 3600, 3660, 21600, 22320].map(diarkeia),
    ['λιγότερο από 1 λεπτό', 'λιγότερο από 1 λεπτό', '1 λεπτό', '35 λεπτά', '1 ώρα', '1 ώρα 1 λεπτό', '6 ώρες', '6 ώρες 12 λεπτά']);
  const tora = Date.parse('2026-12-28T16:00:00Z');
  assert.equal(pote(Date.parse('2026-12-28T12:20:00Z'), tora), 'σήμερα 14:20');
  assert.equal(pote(Date.parse('2026-12-27T21:59:00Z'), tora), 'χθες 23:59');
  assert.equal(pote(Date.parse('2026-12-21T13:10:00Z'), tora), '21/12 15:10');
  assert.equal(keimenoXronou({ eisodos: Date.parse('2026-12-28T12:20:00Z'), episkepsi: 2100, synolo: 21600 }, tora), 'τελευταία φορά: σήμερα 14:20 · 35 λεπτά, σύνολο 6 ώρες');
  assert.equal(keimenoXronou(undefined), 'τελευταία φορά: δεν έχει καταγραφεί ακόμα');
});

test('πάροχος: κείμενο ανά email· άκυρες εγγραφές αγνοούνται· άρνηση = απόρριψη', async () => {
  const k = kosmos();
  k.vasi = { [THESI]: { m: sha('a@example.com'), t: ARXI, eisodos: ARXI, episkepsi: 60, synolo: 3600 }, [`${RIZA}/${ERGO}/u2`]: { m: 'b@example.com', t: 1 } };
  const ana = await paroxos({ fb: k.fb, ergo: ERGO, tora: () => ARXI })(['A@Example.com', 'b@example.com', '']);
  assert.deepEqual([...ana], [['a@example.com', 'τελευταία φορά: σήμερα 12:00 · 1 λεπτό, σύνολο 1 ώρα'], ['b@example.com', 'τελευταία φορά: δεν έχει καταγραφεί ακόμα']]);
  await assert.rejects(paroxos({ fb: { ...k.fb, get: async () => { throw new Error('permission_denied'); } }, ergo: ERGO })(['a@example.com']));
  assert.equal(paroxos({ fb: k.fb, ergo: '' }), null);
});

function eggrafo(defaultView) {
  const doc = { defaultView, addEventListener() {}, createElement(tag) {
    const e = { tagName: tag.toUpperCase(), ownerDocument: doc, children: [], attrs: {}, dataset: {}, akroates: {}, className: '', textContent: '', hidden: false,
      classList: { add: (...x) => { e.className = [e.className, ...x].join(' ').trim(); } }, setAttribute(n, v) { e.attrs[n] = String(v); }, getAttribute: n => e.attrs[n] ?? null,
      append(...c) { e.children.push(...c); }, replaceChildren() { e.children = []; }, addEventListener(t, f) { e.akroates[t] = f; }, contains: () => false };
    return e;
  } };
  return doc;
}
const OMADA = [{ onoma: 'Α. Δοκιμή', email: 'A@example.com' }, { onoma: 'Χωρίς email' }];
async function anoixeOmada(o, defaultView) {
  const h = eggrafo(defaultView).createElement('header');
  kelyfos(h, { selida: 'elegxoi', omada: OMADA, ...o });
  const [koumpi, panel] = h.children[2].children.slice(1);
  const klik = async () => { koumpi.akroates.click(); await ANASA(); };
  await klik();
  return { panel, klik, grammes: () => panel.children[0].children[1].children.filter(x => x.className === 'k-pop-xronos').map(x => x.textContent), simeioseis: () => panel.children.filter(x => x.className === 'k-pop-simeiosi').map(x => x.textContent) };
}

test('«Ομάδα»: γραμμή ανά μέλος και ορατή ενημέρωση ότι καταγράφονται είσοδος και χρόνος, μία φορά', async () => {
  let n = 0;
  const x = async emails => { n++; return new Map(emails.map(e => [e.toLowerCase(), `κείμενο ${n}`])); };
  for (const [o, w] of [[{ xronos: x }], [{}, { ELEGXOI3D: { xronos: x } }]]) {
    n = 0;
    const s = await anoixeOmada(o, w);
    assert.deepEqual(s.grammes(), ['κείμενο 1']);
    assert.equal(s.simeioseis().length, 1);
    assert.match(s.simeioseis()[0], /καταγράφει πότε μπαίνει κάθε μέλος και πόση ώρα/);
    await s.klik(); await s.klik();
    assert.deepEqual([s.grammes(), s.simeioseis().length], [['κείμενο 2'], 1], 'νέα ανάγνωση στο δεύτερο άνοιγμα, καμία διπλή γραμμή');
  }
});

test('«Ομάδα» χωρίς πάροχο ή με άρνηση της βάσης: όπως πριν', async () => {
  const info = console.info;
  console.info = () => {};
  try {
    for (const o of [{}, { xronos: async () => { throw new Error('permission_denied'); } }]) {
      const s = await anoixeOmada(o);
      assert.deepEqual([s.grammes(), s.simeioseis()], [[], []]);
    }
  } finally { console.info = info; }
});

test('κάθε σελίδα μετρά, και ζητά τον κώδικα με import(): χωρίς αυτόν ανοίγει κανονικά', () => {
  const diavase = f => readFileSync(new URL(`../../public/${f}`, import.meta.url), 'utf8');
  for (const f of ['fortotis', 'kataskevi-fortotis', 'meleti-fortotis', 'prometriseis-fortotis', 'statika-fortotis', 'sxedia-fortotis', 'syzitisi-fortotis', 'xiliosta-fortotis']) {
    const k = diavase(`${f}.js`);
    assert.match(k, /import\('\.\/xronos_syndesi\.js'\)[\s\S]{0,200}metraXrono\(db, ergo, xristis\)[\s\S]{0,20}\.catch\(\(\) => \{\}\)/, f);
    assert.doesNotMatch(k, /from '\.\/xronos/, f);
  }
  const url = k => k.match(/https:\/\/www\.gstatic\.com\/firebasejs\/[0-9.]+\/firebase-database\.js/)[0];
  assert.equal(url(diavase('xronos_syndesi.js')), url(diavase('fortotis.js')), 'ίδια έκδοση Firebase, αλλιώς η βάση είναι άλλο αντικείμενο');
});
