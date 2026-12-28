// Η σελίδα μελέτης (public/meleti.html) ανοίγει για κάθε ακίνητο, όχι μόνο για τη χειροποίητη 2.03.
// Τρέχει το inline script της σελίδας σε node:vm με ελαφρύ stub DOM (χωρίς browser, χωρίς νέες εξαρτήσεις)
// και καλεί το __start(D) με ΣΥΝΘΕΤΙΚΑ δεδομένα (κανένα πραγματικό στοιχείο έργου στο repo).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../../public/meleti.html', import.meta.url), 'utf8');
const pinakas = readFileSync(new URL('../../public/pinakas_sxedion.js', import.meta.url), 'utf8');
const script = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*importmap)(?![^>]*type="module")[^>]*>([\s\S]*?)<\/script>/g)]
  .map((x) => x[1]).reduce((a, b) => (b.length > a.length ? b : a), '');

// stub DOM: κάθε ιδιότητα είναι proxy που καλείται· καταγράφει κλήσεις (KL) και αναθέσεις (AN)
function trexe({ apothiki = { getItem: () => null, setItem() {}, removeItem() {} }, kodikas = script } = {}) {
  const KL = [], AN = [];
  const mk = (onoma) => {
    const f = function () {};
    return new Proxy(f, {
      get(t, k) {
        if (k === Symbol.iterator) return function* () {};
        if (k === Symbol.toPrimitive) return (h) => (h === 'number' ? 0 : '');
        if (k === 'then') return undefined;
        if (k === 'length') return 0;
        if (k === 'toString' || k === 'valueOf') return () => '';
        if (typeof k === 'symbol') return undefined;
        if (Object.prototype.hasOwnProperty.call(t, k)) return t[k];
        return mk(String(k));
      },
      set(t, k, v) { AN.push([String(k), v]); return true; },
      apply(t, th, args) { KL.push([onoma, args]); return mk(onoma + '()'); },
      construct() { return mk('new ' + onoma); },
      has() { return true; },
      ownKeys() { return ['prototype']; },
      getOwnPropertyDescriptor(t, k) { return Object.getOwnPropertyDescriptor(t, k); },
    });
  };
  const ctx = {
    console: { log() {}, warn() {}, info() {}, error: (...a) => KL.push(['console.error', a]) },
    Math, JSON, Object, Array, String, Number, Boolean, Set, Map, WeakMap, Promise, Error, TypeError, RegExp, Date, Symbol,
    Infinity, NaN, parseFloat, parseInt, isFinite, isNaN, encodeURIComponent, decodeURIComponent, URLSearchParams,
    Uint8Array, Float32Array, Int32Array, Uint32Array, Uint16Array, ArrayBuffer, DataView, TextDecoder, TextEncoder,
    document: mk('document'), window: mk('window'), navigator: mk('navigator'), location: { search: '', href: '', hash: '' },
    localStorage: apothiki, sessionStorage: apothiki,
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    innerWidth: 1280, innerHeight: 800, scrollY: 0, devicePixelRatio: 1, getComputedStyle: () => mk('style'),
    ResizeObserver: class { observe() {} disconnect() {} }, IntersectionObserver: class { observe() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} }, fetch: () => new Promise(() => {}), Image: class {}, Event: class {},
    CustomEvent: class {}, performance: { now: () => 0 }, getSelection: () => mk('sel'),
  };
  ctx.self = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(pinakas, ctx, { filename: 'pinakas_sxedion.js' });   // το <script src> πριν από τη σελίδα (ADR-0037)
  vm.runInContext(kodikas, ctx, { filename: 'meleti.html' });
  return { ctx, KL, AN };
}

// συνθετικό διαμέρισμα: δύο χώροι, τέσσερις τοίχοι, μακριά από τις συντεταγμένες της 2.03
function synthetiki({ aftomati = false, xwrisBalc = false, meXol = false } = {}) {
  const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const rooms = [
    { id: 'ΣΑΛΟΝΙ_ΚΟΥΖΙΝΑ', name: 'ΣΑΛΟΝΙ Σ', p: R(1000, 2000, 1500, 2400), fill: '#fff4cc', area: 20, lab: [1250, 2200], zwnh: 'ημέρας', hk: '2,70', hn: '' },
    { id: 'Σ-01', name: 'Δωμάτιο Σ', p: R(1500, 2000, 1800, 2400), fill: '#e3f2fd', area: 12, lab: [1650, 2200], zwnh: 'νύχτας', hk: '2,70', hn: '' },
  ];
  if (meXol) rooms.push({ id: 'ΧΟΛ', name: 'ΧΟΛ Σ', p: R(1800, 2000, 1900, 2400), fill: '#eee', area: 4, lab: [1850, 2200], zwnh: 'εξυπηρέτησης', hk: '2,70', hn: '' });
  const walls = [R(980, 1980, 1920, 2000), R(980, 2400, 1920, 2420), R(980, 2000, 1000, 2400), R(1900, 2000, 1920, 2400)].map((p) => ({ m: 'ΤΟΙΧΟΣ', p }));
  const D = {
    ekdosh: '01', arithmos: 'Σ-ΚΜ-01', hmeromhnia: '01/01/2000', etaireia: { eponymia: 'Συνθετική' }, parallagh: '', summary: {}, res: [],
    hier: [['ΕΡΓΟ', 'Συνθετικό'], ['ΟΡΟΦΟΣ', aftomati ? '1ος · στάθμη IFC +9,99' : '1ος · στάθμη +9,99'], ['ΑΚΙΝΗΤΟ', 'Σ-1.01 (Σ1) — δοκιμή'], ['ΕΜΒΑΔΟΝ', '32 τ.μ.']],
    fields: [], L: 900, walls, etics: [], beams: [], balc: [1000, 1700, 1400, 1980], parapets: [], oikodomikh_x: aftomati ? -100000 : 990,
    mat: { 'ΤΟΙΧΟΣ': { fc: '#ccc', hc: '#999', t: 'τοίχος', n: '' } }, rooms, epipla: [], zwnes: [], diadromh: [], portes_syskeywn: [],
    fylla_ntoulapas: [], ragues: [], symvola: [], krisimes: [], metopes: [], metopes_elegxos: [], themata: [], anoigmata: [], lintels: [],
    koufwmata: [], apofash: [], walls3d: walls.map((w) => ({ ...w, y1: 270 })), geo: { lat: 40, lon: 23, vorras_deg: 0, sygklisi_deg: 0, strofi_deg: 0 }, evrimata: [],
  };
  if (xwrisBalc) delete D.balc;
  if (aftomati) D.paragogi = { apo: 'synthetiki', elleipsi: ['δοκιμή'] };
  return D;
}

const ENDEIXI = 'Αυτόματη πρόταση — προς έλεγχο';
const anoixe = (D) => { const r = trexe(); r.ctx.__start(D); return r; };
const keimena = (AN) => AN.filter((a) => a[0] === 'textContent' || a[0] === 'innerHTML').map((a) => String(a[1])).join('\n');
const viewBoxKatopsis = (KL) => KL.filter((k) => k[0] === 'setAttribute' && k[1][0] === 'viewBox').map((k) => String(k[1][1]))
  .filter((v) => !v.startsWith('0 0'))[0];

test('Ανοίγει χωρίς εξαίρεση με δεδομένα τύπου χειροποίητης μελέτης', () => {
  assert.doesNotThrow(() => anoixe(synthetiki({ meXol: true })));
});

test('Ανοίγει χωρίς εξαίρεση με αυτόματη μελέτη χωρίς ΧΟΛ (το σφάλμα των 16 από τα 20 ακίνητα)', () => {
  assert.doesNotThrow(() => anoixe(synthetiki({ aftomati: true })));
});

test('Ανοίγει χωρίς εξαίρεση και χωρίς εξώστη', () => {
  assert.doesNotThrow(() => anoixe(synthetiki({ aftomati: true, xwrisBalc: true })));
});

test('Η ένδειξη «Αυτόματη πρόταση — προς έλεγχο» μόνο όταν τα δεδομένα έχουν paragogi ή protasi', () => {
  assert.ok(anoixe(synthetiki({ aftomati: true })).AN.some((a) => a[0] === 'textContent' && a[1] === ENDEIXI));
  const pr = synthetiki(); pr.protasi = true;
  assert.ok(anoixe(pr).AN.some((a) => a[0] === 'textContent' && a[1] === ENDEIXI));
  assert.ok(!anoixe(synthetiki()).AN.some((a) => a[0] === 'textContent' && a[1] === ENDEIXI));
});

test('Η αρχική προβολή της κάτοψης βγαίνει από το bbox των δεδομένων, όχι από τη 2.03', () => {
  const vb = viewBoxKatopsis(anoixe(synthetiki()).KL);
  assert.ok(vb, 'ορίζεται viewBox κάτοψης');
  const [x, y, w, h] = vb.split(/\s+/).map(Number);
  // bbox τοίχων/χώρων/εξώστη: x 980–1920, y 1700–2420 (στο SVG y = −y)
  assert.ok(x < 980 && x + w > 1920, 'χωρά όλο το πλάτος: ' + vb);
  assert.ok(y < -2420 && y + h > -1700, 'χωρά όλο το ύψος: ' + vb);
  assert.ok(w < 2000 && h < 2000, 'όχι υπερβολικό περιθώριο: ' + vb);
});

test('Οι τιμές της 2.03 δεν είναι καρφωμένες (στάθμη, εξώστης, οικοδομική γραμμή)', () => {
  const ka = keimena(anoixe(synthetiki({ meXol: true })).AN);
  assert.ok(ka.includes('+9,99'), 'η στάθμη από το hier');
  assert.ok(!ka.includes('+6,10'), 'όχι η στάθμη της 2.03');
  assert.ok(!/ενότ\. 59|180 × 590/.test(html), 'κανένα καρφωμένο κείμενο του εξώστη της 2.03');
  assert.ok(!html.includes('const V0=[40,-1440,955,850]'), 'όχι καρφωμένη αρχική προβολή');
  // αυτόματη χωρίς οικοδομική γραμμή (−100000 = δεν υπάρχει στο IFC): καμία γραμμή
  const { KL, AN } = anoixe(synthetiki({ aftomati: true }));
  assert.ok(!AN.some((a) => a[0] === 'textContent' && a[1] === 'οικοδομική γραμμή'));
  assert.ok(!KL.some((k) => k[0] === 'setAttribute' && k[1][0] === 'x1' && Number(k[1][1]) === -100000), 'καμία γραμμή στο −100000');
  // χειροποίητη με οικοδομική γραμμή: φαίνεται, στη θέση των δεδομένων
  const x = anoixe(synthetiki());
  assert.ok(x.AN.some((a) => a[0] === 'textContent' && a[1] === 'οικοδομική γραμμή'));
  assert.ok(x.KL.some((k) => k[0] === 'setAttribute' && k[1][0] === 'x1' && Number(k[1][1]) === 990));
});

test('Ο τίτλος των αναπτυγμάτων παίρνει τα ονόματα από το D.rooms', () => {
  const ka = keimena(anoixe(synthetiki({ aftomati: true })).AN);
  assert.ok(ka.includes('ΣΚ · ΣΑΛΟΝΙ Σ'), 'ο γνωστός χώρος με τον κωδικό του');
  assert.ok(ka.includes('01 · Δωμάτιο Σ'), 'ο χώρος του IFC με κωδικό από το id του');
  assert.ok(!ka.includes('ΧΛ ·'), 'κανένας χώρος που λείπει από τα δεδομένα');
});

test('Σφάλμα φόρτωσης φαίνεται στη σελίδα και γράφεται στο console.error', () => {
  assert.ok(/console\.error\('meleti:',e\)/.test(html));
  assert.ok(html.includes("if(!L.isConnected)(document.getElementById('stage')||document.body).appendChild(L);L.hidden=false;"));
});

// Ύψη σημείων (3D): η σελίδα τρέχει ολόκληρη· από έξω φαίνεται μόνο ο πίνακας στρώσεων ON
const SIMEIO_ON = "setK(['ypsi3d'],ON.ypsi3d);syncG();";
function anoixeMeMnimi(mnimi) {
  const apothiki = { getItem: (k) => mnimi.get(k) ?? null, setItem: (k, v) => { mnimi.set(k, String(v)); }, removeItem: (k) => { mnimi.delete(k); } };
  assert.equal(script.split(SIMEIO_ON).length, 2, 'το κουτάκι της στρώσης συγχρονίζεται μία φορά στο άνοιγμα');
  const r = trexe({ apothiki, kodikas: script.replace(SIMEIO_ON, () => `${SIMEIO_ON}globalThis.__ON=ON;`) });
  r.ctx.__start(synthetiki());
  const allagi = r.KL.filter((k) => k[0] === 'addEventListener' && k[1][0] === 'change' && String(k[1][1]).includes('dataset.sg')).map((k) => k[1][1]);
  assert.equal(allagi.length, 1, 'ένας χειριστής αλλαγής στις στρώσεις');
  const koumpia = r.AN.filter((a) => a[0] === 'onclick' && String(a[1]).includes('for(const k in ON)')).map((a) => a[1]);
  assert.equal(koumpia.length, 2, 'τα κουμπιά «όλα» και «κανένα»');
  return { on: r.ctx.__ON, vale: (k, checked) => allagi[0]({ target: { dataset: { k }, checked } }), ola: koumpia[0], kanena: koumpia[1] };
}

test('Τα ύψη σημείων του 3D είναι κλειστά στο άνοιγμα, οι άλλες στρώσεις ανοιχτές', () => {
  const { on } = anoixeMeMnimi(new Map());
  assert.equal(on.ypsi3d, false);
  assert.ok(Object.entries(on).every(([k, v]) => k === 'ypsi3d' || v === true));
});

test('Η επιλογή για τα ύψη σημείων θυμάται στο επόμενο άνοιγμα (στρώση, «όλα», «κανένα»)', () => {
  const mnimi = new Map();
  anoixeMeMnimi(mnimi).vale('ypsi3d', true);
  assert.equal(anoixeMeMnimi(mnimi).on.ypsi3d, true, 'άνοιξε από τη στρώση');
  anoixeMeMnimi(mnimi).vale('ypsi3d', false);
  assert.equal(anoixeMeMnimi(mnimi).on.ypsi3d, false, 'έκλεισε από τη στρώση');
  anoixeMeMnimi(mnimi).ola();
  assert.equal(anoixeMeMnimi(mnimi).on.ypsi3d, true, 'άνοιξε με «όλα»');
  anoixeMeMnimi(mnimi).kanena();
  assert.equal(anoixeMeMnimi(mnimi).on.ypsi3d, false, 'έκλεισε με «κανένα»');
});

test('Χωρίς πρόσβαση στη μνήμη του browser η σελίδα ανοίγει με κλειστά ύψη', () => {
  const kleisti = { get() { throw new Error('κλειστή μνήμη'); }, set() { throw new Error('κλειστή μνήμη'); } };
  const r = anoixeMeMnimi(kleisti);
  assert.equal(r.on.ypsi3d, false);
  assert.doesNotThrow(() => r.vale('ypsi3d', true));
});

test('Η σελίδα δίνει στο 3D την περιγραφή κάθε στοιχείου, για το είδος στην ετικέτα', () => {
  assert.ok(html.includes('perigrafi:i=>INFO[i]'));
});
