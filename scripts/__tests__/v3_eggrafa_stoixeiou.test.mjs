// ΣΥΓ-08 (#385): έγγραφα στοιχείου (IfcDocumentReference) από το index του ΣΥΓ-Δ, μέσω του κοινού φορτωτή dedomena3d.js.
// ΣΥΝΘΕΤΙΚΑ δεδομένα στη μορφή του dedomena_3d_index.schema.json (pagonis-bim), χωρίς Firebase και χωρίς browser.
// Το UI (eggrafaUI) ελέγχεται εδώ με ελάχιστο ψεύτικο DOM (καμία εξάρτηση)· το τεστ σελίδας έρχεται με τη σύνδεση στη σελίδα.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import './v3_three.mjs';

const { asfalisSyndesmos, morfiEggrafou, eggrafaGid, eggrafaDedomena, eggrafaUI, KEIMENA_EGGRAFON, MINYMA_XORIS_EGGRAFA } = await import('../../public/v3/eggrafa_stoixeiou.js');
const { dedomena3d, sha256Keimenou } = await import('../../public/v3/dedomena3d.js');
const v3 = await import('../../public/v3/index.js');

const G = n => `0${String(n).padStart(3, '0')}AAAAAAAAAAAAAAAAAA`;
const EGG = (kleidi, alla = {}) => ({ kleidi, eidos: 'IfcDocumentReference', tautotita: null, onoma: null, perigrafi: null, topothesia: null, skopos: null, eggrafo: null, stoixeia: [], ...alla });
const INDEX = {
  pigi_ifc: { md5: 'e8510cf96be225d93f50f5f594f2a721' }, orofoi: [],
  eggrafa: [
    EGG('E001', { tautotita: 'ΑΡΧ-01', onoma: 'Κάτοψη ισογείου', topothesia: 'https://example.com/arx/01.pdf', stoixeia: [G(1), G(2)] }),
    EGG('E002', { tautotita: 'ΣΤΑΤ-07', topothesia: 'F:\\Shared\\statika\\07.pdf', stoixeia: [G(1)] }),
    EGG('E003', { eggrafo: { eidos: 'IfcDocumentInformation', tautotita: 'ΤΕΧ-3', onoma: 'Τεχνική περιγραφή', perigrafi: 'Κεφ. 3', topothesia: 'http://example.org/tex3', eggrafo: null, skopos: null }, stoixeia: [G(1)] }),
    EGG('E004', { onoma: 'Κακόβουλο', topothesia: 'javascript:alert(1)', stoixeia: [G(1)] }),
    EGG('E005', { onoma: 'Άλλου στοιχείου', topothesia: 'https://example.com/5', stoixeia: [G(9)] }),
  ],
};

test('ασφαλής σύνδεσμος: μόνο απόλυτο http(s) με διακομιστή· τίποτα άλλο', () => {
  assert.equal(asfalisSyndesmos('https://example.com/a b.pdf'), 'https://example.com/a%20b.pdf');
  assert.equal(asfalisSyndesmos('  http://example.org/x  '), 'http://example.org/x');
  assert.equal(asfalisSyndesmos('HTTPS://EXAMPLE.COM/'), 'https://example.com/');
  for (const kako of ['javascript:alert(1)', 'JavaScript:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)', 'data:text/html,<script>1</script>',
    'file:///C:/x.pdf', 'vbscript:x', 'ftp://example.com/x', '//example.com/x', '/docs/x.pdf', 'docs/x.pdf', 'F:\\Shared\\x.pdf',
    'https://user:pass@example.com/', 'https://user@example.com/', 'https://exa\nmple.com/', '', '   ', null, undefined, 42, {}]) {
    assert.equal(asfalisSyndesmos(kako), null, String(kako));
  }
});

test('μορφή εγγράφου: κενά πεδία από το IfcDocumentInformation· όνομα → αναγνωριστικό → κλειδί', () => {
  assert.deepEqual(morfiEggrafou(INDEX.eggrafa[2]), {
    kleidi: 'E003', eidos: 'IfcDocumentReference', onoma: 'Τεχνική περιγραφή', tautotita: 'ΤΕΧ-3', perigrafi: 'Κεφ. 3', topothesia: 'http://example.org/tex3', syndesmos: 'http://example.org/tex3',
  });
  assert.equal(morfiEggrafou(INDEX.eggrafa[1]).onoma, 'ΣΤΑΤ-07', 'χωρίς όνομα → αναγνωριστικό');
  assert.equal(morfiEggrafou(INDEX.eggrafa[1]).syndesmos, null, 'τοπική διαδρομή = όχι σύνδεσμος');
  assert.equal(morfiEggrafou(EGG('E010')).onoma, 'E010', 'ούτε όνομα ούτε αναγνωριστικό → κλειδί');
  assert.equal(morfiEggrafou(EGG('E011', { onoma: '  ', eggrafo: { onoma: 'Από πληροφορία' } })).onoma, 'Από πληροφορία', 'κενό κείμενο = λείπει');
  assert.equal(morfiEggrafou(EGG('E012', { eidos: 'IfcDocumentInformation' })).eidos, 'IfcDocumentInformation');
  assert.equal(morfiEggrafou(INDEX.eggrafa[3]).syndesmos, null);
});

test('έγγραφα ενός GlobalId: με τη σειρά του index, μόνο τα δικά του, ένωση με τα κλειδιά του ορόφου χωρίς διπλά', () => {
  assert.deepEqual(eggrafaGid(INDEX, G(1)).map(e => e.kleidi), ['E001', 'E002', 'E003', 'E004']);
  assert.deepEqual(eggrafaGid(INDEX, G(2)).map(e => e.kleidi), ['E001']);
  assert.deepEqual(eggrafaGid(INDEX, G(2), ['E005', 'E001']).map(e => e.kleidi), ['E001', 'E005'], 'κλειδιά από τα δεδομένα ορόφου');
  assert.deepEqual(eggrafaGid(INDEX, G(3)), []);
  assert.deepEqual(eggrafaGid(INDEX, 'όχι-gid'), [], 'μη έγκυρο GlobalId');
  assert.deepEqual(eggrafaGid(INDEX, 'όχι-gid', ['E001']), [], 'μη έγκυρο GlobalId: ούτε από τα κλειδιά του ορόφου');
  assert.deepEqual(eggrafaGid({ eggrafa: [EGG('E001', { stoixeia: [''] })] }, ''), [], 'κενό GlobalId');
  assert.deepEqual(eggrafaGid({ eggrafa: [EGG('E001', { stoixeia: [G(1)] }), EGG('E001', { stoixeia: [G(1)] })] }, G(1)).length, 1, 'διπλό κλειδί μία φορά');
  assert.deepEqual(eggrafaGid({}, G(1)), []);
  assert.deepEqual(eggrafaGid(null, G(1)), []);
  assert.deepEqual(eggrafaGid({ eggrafa: [null, 7, EGG('E001', { stoixeia: [G(1)] })] }, G(1)).length, 1, 'σκουπίδια αγνοούνται');
});

/** Βάση-ψεύτης στη μορφή του dedomena3d ({sha, json}): πόσες φορές ζητήθηκε κάθε διαδρομή. */
async function vasi(index = INDEX) {
  const json = JSON.stringify(index), zitiseis = [];
  const eggrafes = index ? { index: { sha: await sha256Keimenou(json), json } } : {};
  const ded = dedomena3d({ fortosi: async d => { zitiseis.push(d); return eggrafes[d] ?? null; } });
  return { pigi: eggrafaDedomena(ded), zitiseis };
}

test('μέσω του ΚΟΙΝΟΥ φορτωτή: μόνο το index, μία φορά, κανένας όροφος', async () => {
  const { pigi, zitiseis } = await vasi();
  const r = await pigi.lista(G(1));
  assert.equal(r.ok, true);
  assert.deepEqual(r.eggrafa.map(e => [e.kleidi, e.syndesmos]), [
    ['E001', 'https://example.com/arx/01.pdf'], ['E002', null], ['E003', 'http://example.org/tex3'], ['E004', null],
  ]);
  await pigi.lista(G(2));
  assert.deepEqual(zitiseis, ['index']);
});

test('χωρίς δεδομένα: μήνυμα, όχι σφάλμα (λείπει το index, λείπει το πεδίο eggrafa, ο φορτωτής πετά)', async () => {
  assert.deepEqual(await (await vasi(null)).pigi.lista(G(1)), { ok: false, minyma: MINYMA_XORIS_EGGRAFA });
  const { eggrafa, ...xoris } = INDEX;
  assert.deepEqual(await (await vasi(xoris)).pigi.lista(G(1)), { ok: false, minyma: MINYMA_XORIS_EGGRAFA });
  const pigi = eggrafaDedomena({ index: async () => { throw new Error('δίκτυο'); } });
  assert.deepEqual(await pigi.lista(G(1)), { ok: false, minyma: MINYMA_XORIS_EGGRAFA });
  assert.throws(() => eggrafaDedomena(null), /λείπει ο φορτωτής/);
});

test('index.js: εξάγει το module (ένα σημείο εισόδου για τη σελίδα)', () => {
  for (const k of ['eggrafaDedomena', 'eggrafaUI', 'eggrafaGid', 'asfalisSyndesmos', 'MINYMA_XORIS_EGGRAFA']) assert.ok(k in v3, k);
});

/** Ελάχιστο ψεύτικο DOM: μόνο ό,τι χρησιμοποιεί το eggrafaUI (το module φτιάχνει στοιχεία με το ownerDocument του δοχείου). */
function pseytikoDom() {
  const ownerDocument = { createElement: tag => stoixeio(tag) };
  function stoixeio(tagName) {
    const e = { tagName, ownerDocument, children: [], parent: null, attrs: {}, dataset: {}, className: '', hidden: false, id: '', _t: '',
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; },
      append(...c) { for (const x of c) { x.parent = this; this.children.push(x); } },
      replaceChildren(...c) { this.children = []; this.append(...c); },
      remove() { if (this.parent) this.parent.children = this.parent.children.filter(x => x !== this); this.parent = null; },
      get textContent() { return this._t + this.children.map(x => x.textContent).join(''); }, set textContent(t) { this._t = String(t); this.children = []; },
      vres(f) { return [this, ...this.children.flatMap(x => x.vres(() => true))].filter(f); },
    };
    return e;
  }
  return stoixeio('div');
}
const TAG = t => x => x.tagName === t;

test('UI: κάρτα «Έγγραφα» στο δοχείο· σύνδεσμοι μόνο http(s), νέα καρτέλα, rel=noopener· τα άλλα ως κείμενο', async () => {
  const doxeio = pseytikoDom(), { pigi } = await vasi();
  const ui = eggrafaUI(doxeio, { pigi });
  assert.equal(doxeio.children[0], ui.riza);
  assert.equal(ui.riza.hidden, true, 'κρυφό χωρίς επιλογή');
  const h3 = ui.riza.vres(TAG('h3'))[0];
  assert.equal(ui.riza.getAttribute('aria-labelledby'), h3.id);
  assert.ok(h3.id, 'ο τίτλος έχει id');
  assert.equal(ui.riza.vres(x => x.getAttribute('aria-live') === 'polite').length, 1);

  const r = await ui.dixe(G(1));
  assert.equal(r.ok, true);
  assert.equal(ui.riza.hidden, false);
  assert.equal(h3.textContent, `${KEIMENA_EGGRAFON.titlos} (4)`);
  const grammes = ui.riza.vres(TAG('li'));
  assert.deepEqual(grammes.map(li => li.dataset.kleidi), ['E001', 'E002', 'E003', 'E004']);
  const syndesmoi = ui.riza.vres(TAG('a'));
  assert.deepEqual(syndesmoi.map(a => [a.href, a.target, a.rel]), [
    ['https://example.com/arx/01.pdf', '_blank', 'noopener noreferrer'], ['http://example.org/tex3', '_blank', 'noopener noreferrer'],
  ]);
  assert.match(syndesmoi[0].title, /ανοίγει σε νέα καρτέλα/);
  assert.equal(grammes[3].vres(TAG('a')).length, 0, 'javascript: όχι σύνδεσμος');
  assert.match(grammes[0].textContent, /Αναγνωριστικό: ΑΡΧ-01/);
  assert.match(grammes[1].textContent, /F:\\Shared\\statika\\07\.pdf \(τοπική διαδρομή/);

  ui.katharise();
  assert.equal(ui.riza.hidden, true);
  assert.equal(ui.riza.vres(TAG('li')).length, 0);
  assert.equal(h3.textContent, KEIMENA_EGGRAFON.titlos);
  ui.katastrofi();
  assert.equal(doxeio.children.length, 0);
});

test('UI: μόνο η τελευταία επιλογή γράφει (καθυστερημένη απάντηση αγνοείται)· katharise ακυρώνει την εκκρεμή', async () => {
  const { pigi: alithini } = await vasi(), stiles = [];
  const pigi = { lista: async (...a) => { await new Promise(r => stiles.push(r)); return alithini.lista(...a); } };
  const ui = eggrafaUI(pseytikoDom(), { pigi });
  const p1 = ui.dixe(G(1)), p2 = ui.dixe(G(2));
  await new Promise(r => setImmediate(r));
  stiles[1](); await p2; stiles[0]();
  assert.equal(await p1, null, 'η παλιά απάντηση αγνοήθηκε');
  assert.deepEqual(ui.riza.vres(TAG('li')).map(li => li.dataset.kleidi), ['E001']);
  const p3 = ui.dixe(G(1)); await new Promise(r => setImmediate(r));
  ui.katharise(); stiles[2]();
  assert.equal(await p3, null);
  assert.equal(ui.riza.hidden, true);
  assert.equal(ui.riza.vres(TAG('li')).length, 0);
});

test('UI: χωρίς δεδομένα / χωρίς έγγραφα / σφάλμα πηγής → μήνυμα· λάθος πηγή → σφάλμα', async () => {
  const minyma = ui => ui.riza.vres(x => x.className === 'v3-eggrafa-minyma').map(x => x.textContent);
  const ui = eggrafaUI(pseytikoDom(), { pigi: (await vasi(null)).pigi });
  await ui.dixe(G(1));
  assert.deepEqual(minyma(ui), [MINYMA_XORIS_EGGRAFA]);
  const ui2 = eggrafaUI(pseytikoDom(), { pigi: (await vasi()).pigi });
  await ui2.dixe(G(3));
  assert.deepEqual(minyma(ui2), [KEIMENA_EGGRAFON.kanena]);
  assert.equal(ui2.riza.vres(TAG('h3'))[0].textContent, `${KEIMENA_EGGRAFON.titlos} (0)`);
  const ui3 = eggrafaUI(pseytikoDom(), { pigi: { lista: async () => { throw new Error('x'); } } });
  await ui3.dixe(G(1));
  assert.deepEqual(minyma(ui3), [KEIMENA_EGGRAFON.xoris]);
  assert.throws(() => eggrafaUI(pseytikoDom(), {}), /λείπει η pigi/);
});

test('UI: χρώματα μόνο από tokens (φωτεινό/σκοτεινό θέμα) και ορατή εστίαση πληκτρολογίου', () => {
  const ui = eggrafaUI(pseytikoDom(), { pigi: { lista: async () => ({ ok: true, eggrafa: [] }) } });
  const css = ui.riza.vres(TAG('style'))[0].textContent;
  assert.match(css, /\.v3-eggrafa a\{color:var\(--ink[,)]/, 'σύνδεσμος με --ink');
  assert.match(css, /\.v3-eggrafa a:focus-visible\{outline:3px solid var\(--focus[,)]/, 'ορατή εστίαση');
  const xromata = css.replace(/var\(--[a-z-]+,#[0-9a-f]{3,8}\)/gi, '').match(/#[0-9a-f]{3,8}\b|rgba?\(/gi);
  assert.equal(xromata, null, `σταθερά χρώματα έξω από token: ${xromata}`);
});
