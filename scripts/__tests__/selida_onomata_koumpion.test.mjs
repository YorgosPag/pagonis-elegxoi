// ADR-0017, «Τύπος πλήκτρων / οργάνωση εντολών», στις δύο αληθινές σελίδες σε Chromium:
//   1. κάθε κουμπί έχει ορατή λέξη ή αριθμό, αλλιώς όνομα (aria-label) ή tooltip (title)·
//   2. κάθε ομάδα «μία επιλογή από πολλές» (ακριβώς ένα πατημένο) είναι .k-seg, αλλιώς είναι δηλωμένη στο OMADES με λόγο·
//   3. νέο κουμπί έξω από .k-seg έχει εντολή του μητρώου (data-entoli): όσα δεν έχουν σήμερα μετριούνται ανά περιέκτη·
//   4. τα κουμπιά που γεννιούνται όταν πατηθεί, ένα ένα, κάθε κουμπί της σελίδας έχουν κι αυτά όνομα, και ισχύουν και γι' αυτά το 2 και το 3.
// Τα 1-3 κοιτούν όσα κουμπιά υπάρχουν στο DOM μετά το άνοιγμα του 3D, και τα κρυφά. Το 4 φτάνει τρία κλικ βαθιά· ό,τι θέλει επιλογή
// στοιχείου (κάρτα στοιχείου, παράθυρο απομόνωσης) το ελέγχει όσο μπορεί το selida_koumpia_panel.test.mjs.
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MITROO } from '../../public/v3/mitroo_entolon.js';
import { anoixeSelida } from './selida_chromium.mjs';
import { anoixeMeleti, EPILOGES } from './selida_meleti_ypodoxi.mjs';
import { pseytikiVasi } from './selida_pseytika.mjs';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');

/** Κουμπιά χωρίς όνομα όσο είναι άδεια και κρυφά: id → λόγος. */
const ADEIA = { ver: 'κρυφό και άδειο ώσπου να φορτωθεί η έκδοση, μετά έχει κείμενο' };

/** Ομάδες με ένα πατημένο κουμπί χωρίς .k-seg, ανά σελίδα: id ή πρώτη κλάση → λόγος. Οι «εκκρεμεί» μόνο λιγοστεύουν. */
const OMADES = {
  elegxoi: {
    prov: 'εκκρεμεί: Κάτοψη / 3D / Κάτοψη + 3D',
    platos: 'εκκρεμεί: Πάνελ / Πλήρης οθόνη',
    v3axnos: 'ανεξάρτητοι διακόπτες: αχνός όροφος, πάνω, κάτω',
    kinRola: 'σκαλοπάτια ολισθητή: 0 / 50 / 100 %, σε άλλη θέση κανένα πατημένο',
    kinEpipla: 'σκαλοπάτια ολισθητή: 0 / 50 / 100 %, σε άλλη θέση κανένα πατημένο',
    kinFylla: 'σκαλοπάτια ολισθητή: 0 / 50 / 100 %, σε άλλη θέση κανένα πατημένο',
  },
  meleti: {},
};
/** Το ίδιο, για ομάδες που γεννιούνται μετά από κλικ. */
const OMADES_META_KLIK = { elegxoi: {}, meleti: { rb: 'εκκρεμεί: δωμάτιο και τοίχος στα Αναπτύγματα (παραγόμενη σελίδα)' } };
const ANOTATO_EKKREMON = 3;

/** Οι γραμμές του δέντρου «Επίπεδα» (.k-ep) είναι δεδομένα, όχι εντολές: το πλήθος τους είναι όσα τα επίπεδα και δεν μετρά εδώ. */
/** Πόσα κουμπιά ανά περιέκτη δεν έχουν data-entoli (φίλτρα, τιμές, καρτέλες, σύνδεση, παλιά πάνελ). Οι αριθμοί μόνο μικραίνουν. */
const EKTOS_MITROOU = {
  elegxoi: {
    eisodos: 2, 'k-kelyfos-deksia': 3, 'k-pop-logariasmos': 1, kelyfos: 1, checks: 1, 'bar-ergaleia': 1, td: 3,
    'v3-ergaleio-kamera': 2, 'klim-g': 4, v3modes: 3, v3axnos: 3,
    v3cuts: 3, v3emf: 5, 'v3-metakinisi-panel': 1, kinRola: 3, kinEpipla: 3, kinFylla: 3, kinAnelk: 2, v3met: 5,
    'v3-ids': 1, 'v3-exagogi-menou': 5, 'v3-mesa-mesa': 4, 'v3-ilios-koumpia': 2, 'v3-ilios-pinakas': 1, 'v3-klimaka-g': 5, 'v3-fylla-grammi': 1,
    'k5-tabs': 3, 'v3th-r': 1, 'v3-themata-filtra': 6, t2card: 1, atabs: 3,
  },
  meleti: {
    eisodos: 2, 'v3-ea': 3, 'v3-ea-filtro': 1, st: 1, kinRola: 3, kinEpipla: 3, kinFylla: 3, wv: 4, 'v3-fylla-grammi': 4,
    tabs: 6, body: 1,
  },
};

/** Το ίδιο, για κουμπιά που γεννιούνται μετά από κλικ: τα περισσότερα που φάνηκαν μαζί. */
const EKTOS_META_KLIK = {
  elegxoi: { td: 3, v3op: 3, 'v3-dentro-ergaleia': 2, 'v3-dentro-gr': 2 },
  meleti: { rb: 7 },
};

/** Τρέχει στη σελίδα: ομάδες με ακριβώς ένα πατημένο κουμπί, έξω από .k-seg. Μενού και καρτέλες έχουν δικό τους σχήμα (role menu / tablist). */
const VRES_OMADES = `
  const onoma = p => p.id || p.classList[0] || p.tagName.toLowerCase();
  const EPILOGI = 'button[aria-pressed], button[aria-checked]';
  const omadesXorisSeg = () => [...new Set([...document.querySelectorAll(EPILOGI)].map(b => b.parentElement))]
    .filter(p => !p.closest('.k-seg, [role="menu"], [role="tablist"]'))
    .filter(p => { const k = [...p.children].filter(b => b.matches(EPILOGI));
      return k.length > 1 && k.filter(b => (b.getAttribute('aria-pressed') ?? b.getAttribute('aria-checked')) === 'true').length === 1; });`;

const METRISI = `
  ${VRES_OMADES}
  const xoris = [...document.querySelectorAll('button')]
    .filter(b => !/[\\p{L}\\d]/u.test(b.textContent) && !b.getAttribute('aria-label')?.trim() && !b.title.trim())
    .map(b => b.id || b.className || b.outerHTML.slice(0, 120));
  const omades = omadesXorisSeg().map(onoma).sort();
  const ektos = {};
  for (const b of document.querySelectorAll('button:not([data-entoli])')) if (!b.closest('.k-seg, .k-ep')) { const p = onoma(b.parentElement); ektos[p] = (ektos[p] ?? 0) + 1; }
  const entoles = [...new Set([...document.querySelectorAll('button[data-entoli]')].map(b => b.dataset.entoli))];
  return { ektos, entoles, plithos: document.querySelectorAll('button').length, xoris, omades };`;

/** Ένα κουμπί μόνο με σύμβολο και μία ομάδα χωρίς .k-seg: ο έλεγχος πρέπει να πιάσει και τα δύο. */
const PARAVASEIS = `document.body.insertAdjacentHTML('beforeend',
  '<div id="dokimi-omada"><button aria-pressed="true">Α</button><button aria-pressed="false">Β</button></div><button id="dokimi-symvolo">×</button>');`;

/** Σελίδα ελέγχων: οι κινήσεις στήνονται μετά το 3D, σε δικό τους χρόνο: πριν από αυτό τα κουμπιά τους δεν έχουν aria-pressed. Στα ψεύτικα δεδομένα της μελέτης δεν στήνονται ποτέ. */
const KINISEIS = `['#kinRola', '#kinEpipla'].every(k => document.querySelector(k + ' [aria-pressed]'))`;

/** Το 3D φτάνει στο τεστ ως __v3, για την επιλογή στοιχείου χωρίς κλικ στον καμβά. */
const allagi = (p, k) => (p === '/index.html' ? k.replace("box.classList.add('neo');", "box.classList.add('neo'); window.__v3 = v3;") : k);

const SELIDES = {
  elegxoi: async () => {
    const s = await anoixeSelida({ publicRiza: PUBLIC, vasi: pseytikiVasi(), query: '?provoli=3d', platos: 1400, allagi });
    try {
      await s.perimene(`document.querySelector('.v3bar .k-perissotera') && document.querySelector('#v3msg').hidden`, 'το 3D άνοιξε');
      await s.perimene(KINISEIS, 'στήθηκαν οι κινήσεις');
      // η HTML έχει την οριζόντια τομή πατημένη ώσπου το 3D να στείλει την πρώτη κατάσταση τομής
      await s.perimene(`document.querySelector('#v3cuts [data-c=h]').getAttribute('aria-pressed') === 'false'`, 'ήρθε η κατάσταση της τομής');
      return s;
    } catch (e) { await s.kleise(); throw e; }
  },
  meleti: async () => {
    const s = await anoixeMeleti(1500);
    try {
      await s.perimene(`document.querySelector('.v3-fylla-grammi [data-proxy] .v3-eik')`, 'το μητρώο στόλισε τα κουμπιά');
      return s;
    } catch (e) { await s.kleise(); throw e; }
  },
};

for (const [selida, anoixe] of Object.entries(SELIDES)) {
  test(`σελίδα ${selida}: κάθε κουμπί έχει όνομα, κάθε «μία από πολλές» είναι .k-seg ή δηλωμένη`, EPILOGES, async () => {
    const s = await anoixe();
    try {
      const m = await s.trexe(METRISI);
      assert.ok(m.plithos > 40, `βρέθηκαν τα κουμπιά (${m.plithos})`);
      assert.deepEqual(m.xoris.filter(k => !Object.hasOwn(ADEIA, k)), [], 'κουμπί μόνο με σύμβολο ή εικονίδιο: βάλε aria-label ή title');
      assert.deepEqual(m.omades, Object.keys(OMADES[selida]).sort(),
        'νέα ομάδα «μία από πολλές»: κάνε την .k-seg (ADR-0017)· αν έγινε ήδη .k-seg, βγάλε την από το OMADES');
      const parapano = Object.entries(m.ektos).filter(([p, n]) => n > (EKTOS_MITROOU[selida][p] ?? 0)).map(([p, n]) => `${p}: ${n}`);
      assert.deepEqual(parapano, [], 'νέο κουμπί χωρίς εντολή: γράψε το στο public/v3/mitroo_entolon.js (ADR-0017)');
      assert.deepEqual(m.entoles.filter(id => !MITROO.some(e => e.id === id)), [], 'data-entoli που δεν υπάρχει στο μητρώο');
      await s.trexe(PARAVASEIS);
      const p = await s.trexe(METRISI);
      assert.ok(p.xoris.includes('dokimi-symvolo') && p.omades.includes('dokimi-omada') && p.ektos['dokimi-omada'] === 2, 'ο έλεγχος πιάνει τις δοκιμαστικές παραβάσεις');
    } finally { await s.kleise(); }
  });
}

/**
 * Πατά κάθε κουμπί που υπήρχε στην αρχή, μετά όσα γέννησε το κλικ του και όσα γέννησαν εκείνα, και μαζεύει όσα γεννήθηκαν στο μεταξύ, και όσα έσβησαν πριν από το τέλος.
 * Τα παράθυρα του browser (print, prompt, επιλογή αρχείου) θα πάγωναν τη σελίδα: απαντούν αμέσως «άκυρο».
 */
const VOITHOI = `
  window.alert = window.print = () => {}; window.prompt = () => null; window.confirm = () => false;
  const klik = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () { if (this.type !== 'file') klik.call(this); };
  ${VRES_OMADES}
  const arxika = new Set(document.querySelectorAll('button')), nea = new Map(), omades = new Map(), ektos = {};
  const patithikan = new Set();
  let patimena = 0, deytera = 0, trita = 0;
  const metra = apo => {
    const gennithikan = [...document.querySelectorAll('button')].filter(n => !arxika.has(n) && !nea.has(n));
    for (const n of gennithikan) nea.set(n, apo);
    for (const p of omadesXorisSeg()) if ([...p.children].some(k => nea.has(k)) && !omades.has(onoma(p))) omades.set(onoma(p), apo);
    // Όσα υπάρχουν μαζί αυτή τη στιγμή· κρατά το μέγιστο, αλλιώς κάθε ξαναζωγράφισμα θα μετρούσε διπλά.
    const tora = {};
    for (const n of document.querySelectorAll('button:not([data-entoli])')) if (nea.has(n) && !n.closest('.k-seg, .k-ep')) { const p = onoma(n.parentElement); tora[p] = (tora[p] ?? 0) + 1; }
    for (const [p, n] of Object.entries(tora)) ektos[p] = Math.max(ektos[p] ?? 0, n);
    return gennithikan;
  };
  const pata = async (b, apo) => {
    if (patithikan.has(b) || !b.isConnected || b.disabled || b.closest('#eisodos') || /Αποσύνδεση/.test(b.textContent)) return [];
    patithikan.add(b); b.click();
    await new Promise(r => setTimeout(r, 60));
    return metra(apo);
  };
  const leei = b => b.dataset.entoli || b.id || b.textContent.trim().slice(0, 30);
  const apotelesma = () => ({ patimena, deytera, trita, nea: nea.size, omades: [...omades].map(([o, apo]) => apo + ' → ' + o), ektos,
    xoris: [...nea].filter(([b]) => !/[\\p{L}\\d]/u.test(b.textContent) && !b.getAttribute('aria-label')?.trim() && !b.title.trim())
      .map(([b, apo]) => apo + ' → ' + (b.id || b.className || b.outerHTML.slice(0, 120))) });`;

const PATA_OLA = `
  ${VOITHOI}
  const tritaIdi = new Set();
  for (const b of arxika) {
    const apo = leei(b), gennithikan = await pata(b, apo);
    if (patithikan.has(b)) patimena += 1;
    // Δεύτερο κλικ: ό,τι γέννησε το πρώτο, όσο υπάρχει ακόμη. Τρίτο: ό,τι γέννησε το δεύτερο, μία φορά ανά περιέκτη και όνομα,
    // αλλιώς κάθε ξαναζωγράφισμα μιας λίστας θα ξαναπατούσε ολόκληρη τη λίστα.
    for (const n of gennithikan) {
      const apo2 = apo + ' → ' + leei(n), tritis = await pata(n, apo2);
      if (patithikan.has(n)) deytera += 1;
      for (const x of tritis) {
        const k = onoma(x.parentElement ?? x) + '/' + leei(x);
        if (tritaIdi.has(k)) continue;
        await pata(x, apo2 + ' → ' + leei(x)); if (patithikan.has(x)) { trita += 1; tritaIdi.add(k); }
      }
    }
  }
  return apotelesma();`;

/** Επιλέγει στοιχείο του 3D και πατά ένα ένα όσα κουμπιά βγήκαν. Πριν από κάθε κλικ επιλέγει ξανά: το προηγούμενο μπορεί να έκλεισε την επιλογή. */
const PATA_EPILOGIS = `
  ${VOITHOI}
  const epilexe = async () => { await __v3.epilogi.stoixeio('1', 0); 
    for (let i = 0; i < 100 && !document.querySelector('#info [data-e="apom"] .v3-eik'); i += 1) await new Promise(r => setTimeout(r, 50)); };
  const egine = new Set();
  for (;;) {
    await epilexe();
    metra('επιλογή στοιχείου');
    const b = [...nea.keys()].find(n => n.isConnected && !n.disabled && n.offsetParent && !egine.has(leei(n)));
    if (!b) break;
    egine.add(leei(b)); await pata(b, 'επιλογή στοιχείου → ' + leei(b));
    patimena += 1;
  }
  return { ...apotelesma(), egine: [...egine] };`;

/** Κουμπί που στο κλικ φτιάχνει κουμπί χωρίς όνομα και ομάδα χωρίς .k-seg και χωρίς εντολή: και στο δεύτερο και στο τρίτο κλικ από ένα ακόμη χωρίς όνομα: ο έλεγχος πρέπει να τα πιάσει όλα. */
const KRYFI_PARAVASI = `const b = document.createElement('button'); b.id = 'dokimi-anoigei'; b.textContent = 'Άνοιξε';
  b.onclick = () => { b.onclick = null; b.insertAdjacentHTML('afterend', '<button id="dokimi-neo">×</button><div id="dokimi-nea-omada"><button aria-pressed="true">Α</button><button aria-pressed="false">Β</button></div>');
    const n = document.querySelector('#dokimi-neo'); n.onclick = () => { n.onclick = null; n.insertAdjacentHTML('afterend', '<button id="dokimi-deytero">×</button>');
      const t = document.querySelector('#dokimi-deytero'); t.onclick = () => { t.onclick = null; t.insertAdjacentHTML('afterend', '<button id="dokimi-trito">×</button>'); }; }; };
  const d = document.createElement('div'); d.id = 'dokimi-klik'; d.append(b); document.body.append(d);`;

for (const [selida, anoixe] of Object.entries(SELIDES)) {
  test(`σελίδα ${selida}: έχουν όνομα, κοινή μορφή ομάδας και εντολή του μητρώου και τα κουμπιά που φτιάχνονται μετά από κλικ`, EPILOGES, async () => {
    const s = await anoixe();
    try {
      await s.trexe(KRYFI_PARAVASI);
      const m = await s.trexe(PATA_OLA);
      assert.ok(m.patimena > 40 && m.deytera > 5 && m.trita > 1 && m.nea > 10, `πατήθηκαν κουμπιά και γεννήθηκαν νέα (${m.patimena}, ${m.deytera}, ${m.trita}, ${m.nea})`);
      assert.deepEqual(m.xoris, ['dokimi-anoigei → dokimi-neo', 'dokimi-anoigei → dokimi-neo → dokimi-deytero',
        'dokimi-anoigei → dokimi-neo → dokimi-deytero → dokimi-trito'], 'μόνο η δοκιμαστική παράβαση· αλλιώς βάλε aria-label ή title (κουμπί που πατήθηκε → νέο κουμπί)');
      const gnostes = { ...OMADES[selida], ...OMADES_META_KLIK[selida] };
      assert.deepEqual(m.omades.filter(o => !Object.hasOwn(gnostes, o.split(' → ').at(-1))), ['dokimi-anoigei → dokimi-nea-omada'],
        'μόνο η δοκιμαστική παράβαση· αλλιώς κάνε τη νέα ομάδα .k-seg (ADR-0017)');
      assert.deepEqual(Object.entries(m.ektos).filter(([p, n]) => n > (EKTOS_META_KLIK[selida][p] ?? 0)).sort(), [['dokimi-klik', 3], ['dokimi-nea-omada', 2]],
        'μόνο η δοκιμαστική παράβαση· αλλιώς γράψε την εντολή του νέου κουμπιού στο public/v3/mitroo_entolon.js (ADR-0017)');
    } finally { await s.kleise(); }
  });
}

test('OMADES: κάθε γραμμή έχει λόγο, οι εκκρεμείς μόνο λιγοστεύουν', () => {
  const logoi = [...Object.values(OMADES), ...Object.values(OMADES_META_KLIK)].flatMap(o => Object.values(o));
  for (const l of logoi) assert.match(l, /^(εκκρεμεί|ανεξάρτητοι διακόπτες|σκαλοπάτια ολισθητή): .{10,}/);
  assert.equal(logoi.filter(l => l.startsWith('εκκρεμεί')).length, ANOTATO_EKKREMON, 'μία λιγότερη; κατέβασε και το ANOTATO_EKKREMON');
});

/** Κουμπιά χωρίς εντολή όσο είναι επιλεγμένο στοιχείο (το δέντρο ανοίγει ως το στοιχείο). Οι αριθμοί μόνο μικραίνουν. */
const EKTOS_ME_EPILOGI = { 'v3-dentro-ergaleia': 2, 'v3-dentro-gr': 6 };

test('σελίδα elegxoi: τα κουμπιά που βγαίνουν με επιλεγμένο στοιχείο έχουν όνομα, κοινή μορφή ομάδας και εντολή του μητρώου', EPILOGES, async () => {
  const s = await SELIDES.elegxoi();
  try {
    await s.perimene(`window.__v3 && __v3.stoixeia('1')?.length > 1`, 'φορτώθηκαν τα στοιχεία του 1ου');
    const m = await s.trexe(PATA_EPILOGIS);
    assert.ok(['apomonosi', 'krypse', 'plaisiosi'].every(e => m.egine.includes(e)), `πατήθηκαν οι εντολές της επιλογής (${m.egine})`);
    assert.deepEqual(m.xoris, [], 'κουμπί μόνο με σύμβολο ή εικονίδιο: βάλε aria-label ή title');
    assert.deepEqual(m.omades.filter(o => !Object.hasOwn(OMADES.elegxoi, o.split(' → ').at(-1))), [], 'κάνε τη νέα ομάδα .k-seg (ADR-0017)');
    assert.deepEqual(Object.entries(m.ektos).filter(([p, n]) => n > (EKTOS_ME_EPILOGI[p] ?? 0)), [],
      'γράψε την εντολή του νέου κουμπιού στο public/v3/mitroo_entolon.js (ADR-0017)');
  } finally { await s.kleise(); }
});
