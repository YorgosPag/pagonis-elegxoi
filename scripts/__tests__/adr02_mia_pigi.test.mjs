// ADR-0002: μία πηγή αλήθειας, το IFC. Το τεστ κοκκινίζει όταν:
// * η βάση αποκτά νέο κλάδο χωρίς κατηγορία (από IFC, μεταβατικός χειροποίητος, δεδομένα εφαρμογής)·
// * οι μεταβατικοί χειροποίητοι κλάδοι αυξάνονται·
// * νέο αρχείο κώδικα διαβάζει ή γράφει μεταβατικό χειροποίητο κλάδο (νέα λειτουργία διαβάζει μόνο το IFC)·
// * νέο script γράφει κλάδο του IFC παρακάμπτοντας τα script που ανεβάζουν με sha256 της πηγής·
// * ο κώδικας του public φορτώνει από το δίκτυο (fetch, XMLHttpRequest, EventSource, import JSON) σε νέο σημείο,
//   ή αναφέρει νέο αρχείο .json χωρίς κατηγορία· τα μεταβατικά χειροποίητα .json μόνο λιγοστεύουν.
// Όπως κάνουν οι μεγάλες ομάδες με τα «deprecated APIs» (π.χ. allowlist των παλιών χρηστών και πάγωμα, ώστε η λίστα
// μόνο να μικραίνει): οι σημερινοί αναγνώστες είναι καταγεγραμμένοι και κάθε νέος θέλει απόφαση.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lexeisArxeiou } from './lexeis_js.mjs';

const RIZA = join(import.meta.dirname, '..', '..');

/** Κάθε κλάδος της βάσης με την κατηγορία του (πρόθεμα ως την άνω-κάτω τελεία). */
export const KLADOI = Object.freeze({
  montela: 'ifc: τα GLB του μοντέλου, παραγόμενα από το IFC, με sha256 ανά όροφο',
  dedomena3d: 'ifc: η εξαγωγή δεδομένων 3D του IFC, με sha256 ανά αρχείο',
  erga: 'μεταβατικό: τα δεδομένα της σελίδας ελέγχων από τον φάκελο του έργου',
  meletes: 'μεταβατικό: τα JSON των μελετών ακινήτων, ως να μεταφερθούν στο IFC',
  sxedia: 'εφαρμογής: τα φύλλα SVG του φακέλου της άδειας, έγγραφα προς προβολή· καμία σελίδα δεν βγάζει δεδομένα κτιρίου από αυτά',
  sxedia_dwg: 'εφαρμογής: τα ίδια φύλλα σε DWG, αρχεία προς λήψη με το sha256 του φύλλου από το οποίο βγήκαν· καμία σελίδα δεν τα διαβάζει',
  xiliosta: 'εφαρμογής: ο πίνακας ποσοστών και η έξοδος της εντολής xiliosta του pagonis-bim, έγγραφο προς προβολή με το sha256 κάθε πηγής του· η σελίδα δεν υπολογίζει',
  statika: 'εφαρμογής: τα αποτελέσματα του στατικού προγράμματος από script, έγγραφο προς προβολή με το sha256 της λύσης και του IFC· η σελίδα δεν υπολογίζει (ADR-0034)',
  prometriseis: 'εφαρμογής: ποσότητες υλικών ανά συνεργείο από script, έγγραφο προς προβολή με το sha256 κάθε IFC· η σελίδα δεν υπολογίζει (ADR-0049)',
  meli: 'εφαρμογής: πώς φαίνονται τα μέλη της ομάδας',
  diaxeiristes: 'εφαρμογής: ποιοι διαχειρίζονται τα θέματα',
  fotografies: 'εφαρμογής: φωτογραφίες των θεμάτων',
  episkepseis: 'εφαρμογής: τι είδε τελευταία κάθε χρήστης',
  parousia: 'εφαρμογής: ποιος είναι συνδεδεμένος τώρα',
  xronos: 'εφαρμογής: πότε μπήκε κάθε μέλος τελευταία φορά και πόση ώρα έμεινε (ADR-0043)',
  themata_ar: 'εφαρμογής: αρίθμηση των θεμάτων',
  themata: 'εφαρμογής: θέματα (BCF) που γράφουν οι χρήστες',
});
export const ANOTATO_METAVATIKON = 2;

/** Οι μόνες σημερινές αναγνώσεις μεταβατικού κλάδου (κατάλογος εξαιρέσεων): αρχείο και λόγος. Η λίστα μόνο μικραίνει. */
export const METAVATIKOI_XRISTES = Object.freeze({
  erga: {
    'public/fortotis.js': 'η σελίδα ελέγχων διαβάζει τα δεδομένα της από τον φάκελο του έργου, ως να βγαίνουν από το IFC',
    'scripts/anevasma.mjs': 'ανεβάζει τα δεδομένα της σελίδας ελέγχων στη βάση',
  },
  meletes: {
    'public/fortotis.js': 'η σελίδα ελέγχων δείχνει τον βορρά από τη μελέτη (ΜΕΛ-IFC)',
    'public/meleti-fortotis.js': 'η σελίδα μελέτης διαβάζει τα JSON της (ΜΕΛ-IFC)',
    'scripts/meletes.mjs': 'ανεβάζει τα JSON των μελετών στη βάση (ΜΕΛ-IFC)',
  },
});
/** Όριο των εξαιρέσεων: μόνο μειώνεται, ποτέ δεν αυξάνεται. */
export const ANOTATO_METAVATIKON_XRISTON = 5;

/** Τα μόνα αρχεία του public που φορτώνουν από το δίκτυο, με λόγο και πλήθος κλήσεων. Νέα κλήση θέλει απόφαση. */
export const DIKTYO_PUBLIC = Object.freeze({
  'public/ekdosi.js': { logos: 'η ένδειξη έκδοσης από το ekdosi.json που γράφει το deploy', kliseis: 1 },
  'public/fortotis.js': { logos: 'οι ρυθμίσεις του Firebase Hosting (/__/firebase/init.json)', kliseis: 1 },
  'public/meleti-fortotis.js': { logos: 'οι ρυθμίσεις του Firebase Hosting (/__/firebase/init.json)', kliseis: 1 },
  'public/sxedia-fortotis.js': { logos: 'οι ρυθμίσεις του Firebase Hosting (/__/firebase/init.json)', kliseis: 1 },
  'public/kataskevi-fortotis.js': { logos: 'οι ρυθμίσεις του Firebase Hosting (/__/firebase/init.json)', kliseis: 1 },
  'public/prometriseis-fortotis.js': { logos: 'οι ρυθμίσεις του Firebase Hosting (/__/firebase/init.json)', kliseis: 1 },
  'public/statika-fortotis.js': { logos: 'οι ρυθμίσεις του Firebase Hosting (/__/firebase/init.json)', kliseis: 1 },
  'public/syzitisi-fortotis.js': { logos: 'οι ρυθμίσεις του Firebase Hosting (/__/firebase/init.json)', kliseis: 1 },
  'public/xiliosta-fortotis.js': { logos: 'οι ρυθμίσεις του Firebase Hosting (/__/firebase/init.json)', kliseis: 1 },
  'public/v3/dokimi.js': { logos: 'η σελίδα δοκιμής του v3: ευρετήριο και GLB του μοντέλου από τοπικό server', kliseis: 2 },
});
/** Κάθε όνομα .json που αναφέρει ο κώδικας του public, με κατηγορία (ως την άνω-κάτω τελεία) και λόγο. */
export const JSON_PUBLIC = Object.freeze({
  'ekdosi.json': 'παραγόμενο: scripts/ekdosi_kodika.mjs, πριν από κάθε deploy',
  'init.json': 'υποδομής: οι ρυθμίσεις του Firebase Hosting',
  'montelo_3d_index.json': 'ifc: το ευρετήριο του μοντέλου 3D, παραγόμενο από το IFC με sha256 ανά όροφο',
});
/** Μεταβατικά χειροποίητα .json που διαβάζει το public: σήμερα κανένα· το όριο μόνο μειώνεται. */
export const ANOTATO_XEIROPOIITON_JSON = 0;
/** Τα μόνα script που γράφουν κλάδο του IFC (ανεβάζουν με sha256 της πηγής). */
export const GRAFEIS_IFC = Object.freeze({
  montela: ['scripts/vasi_montelou.mjs'],
  dedomena3d: ['scripts/dedomena3d.mjs'],
});
/** Script που ΜΟΝΟ διαβάζουν κλάδο του IFC (δηλωμένοι αναγνώστες: δεν γράφουν ποτέ, ο κανόνας των γραφέων μένει ίδιος). */
export const ANAGNOSTES_IFC = Object.freeze({
  dedomena3d: ['scripts/gefyra_lythike.mjs'],
});

export const katigoria = logos => /^([^:]+):/.exec(logos)?.[1];
export const kladoiKatigorias = (kladoi, k) => Object.keys(kladoi).filter(r => katigoria(kladoi[r]) === k).sort();

/** Συμβολοσειρά που είναι διαδρομή του κλάδου: 'riza', 'riza/…', '/riza', '…/riza/…'. */
const diadromiKladou = (s, riza) => s === riza || s.startsWith(`${riza}/`) || s.endsWith(`/${riza}`) || s.includes(`/${riza}/`);
const eggrafiRe = /(?<![\w$.])(?:set|update|push|remove|transaction|runTransaction)\s*\(|\b(?:ref|child)\s*\([^()]*(?:\([^()]*\)[^()]*)*\)\s*\.\s*(?:set|update|push|remove|transaction)\s*\(/;
const eggrafiCli = /^database:(?:set|update|push|remove)$/;

/** Αρχεία που αναφέρουν τον κλάδο ως διαδρομή της βάσης, σε οποιαδήποτε συμβολοσειρά (εκτός σχολίων). */
export function xristes(arxeia, riza) {
  return Object.keys(arxeia).filter(a => lexeisArxeiou(a, arxeia[a]).symvoloseires.some(s => diadromiKladou(s, riza))).sort();
}

/** Αρχεία που αναφέρουν τον κλάδο και γράφουν στη βάση (σε όποια γραμμή κι αν είναι η εγγραφή). */
export function grafeis(arxeia, riza) {
  return xristes(arxeia, riza).filter(a => {
    const { symvoloseires, kodikas } = lexeisArxeiou(a, arxeia[a]);
    return eggrafiRe.test(kodikas) || symvoloseires.some(s => eggrafiCli.test(s));
  });
}

/** Πόσες φορτώσεις από το δίκτυο έχει ο κώδικας (fetch, XMLHttpRequest, EventSource, WebSocket, import με type 'json'). */
export function kliseisDiktyou(a, keimeno) {
  const { symvoloseires, kodikas } = lexeisArxeiou(a, keimeno);
  const json = [...kodikas.matchAll(/\btype\s*:\s*"#(\d+)"/g)].filter(m => symvoloseires[m[1]] === 'json').length;
  return (kodikas.match(/\b(?:fetch|XMLHttpRequest|EventSource|WebSocket)\b/g) || []).length + json;
}

/** Τα ονόματα .json που αναφέρει ο κώδικας (σε συμβολοσειρές, όχι σε σχόλια). */
export function onomataJson(a, keimeno) {
  const onomata = lexeisArxeiou(a, keimeno).symvoloseires.flatMap(s => s.match(/[^\s'"`,/{}$]*\.json\b/g) || []);
  return [...new Set(onomata.map(o => o || '.json'))].sort();
}

/** Ο κώδικας του repo: public (και οι παραγόμενες σελίδες) και scripts, χωρίς τεστ και βιβλιοθήκες τρίτων. */
function kodikas() {
  const lista = execFileSync('git', ['ls-files', 'public', 'scripts'], { cwd: RIZA, encoding: 'utf8' }).split('\n');
  const arxeia = {};
  for (const a of lista) {
    if (!/\.(?:m?js|html)$/.test(a) || a.includes('/__tests__/') || /three-|vendor\//.test(a)) continue;
    arxeia[a] = readFileSync(join(RIZA, a), 'utf8');
  }
  return arxeia;
}

test('ADR-0002: xristes και grafeis βρίσκουν διαδρομές της βάσης, όχι λέξεις', () => {
  const arxeia = {
    'a.js': 'get(ref(db, `meletes/${ergo}/${k}`));',
    'b.mjs': "firebase(['database:set', `/meletes/${ergo}`, pano]);",
    'c.mjs': 'const f = conf.meletes; // "meletes/" μόνο σε σχόλιο\n/* ref(db, \'meletes\') */',
    'd.js': "const RIZA = 'meletes';",
    'e.js': 'set(ref(db, `meletes/${ergo}/x`), 1);',
    'f.js': "const x = 'meletesX/a'; const y = `/montela/${e}`; const r = /'meletes'/;",
    'g.mjs': 'throw new Error(\'λείπει η λίστα "meletes" στο config.json\');',
    'h.js': "onValue(ref(db, 'meletes'), f);",
    'i.js': 'transaction(ref(db, `meletes/${ergo}/n`), f);',
    'j.js': "get(child(ref(db), 'meletes'));",
    'k.js': "let r = 'meletes'; get(ref(db, r));",
    'l.js': "const P = { m: 'meletes' }; onValue(ref(db, P.m), f);",
    'm.js': 'set(\n  ref(db, `${"meletes"}/${e}`),\n  1);',
    'n.js': "const p = 'meletes/' + e;\nawait update(ref(db, p), v);",
    'o.js': "ref(db, 'meletes').set(1);",
    'p.js': "const m = new Map(); m.set('meletes', 1);",
    'q.html': '<p>meletes/</p><script>get(ref(db, "meletes"))</script>',
    'r.js': "const s = 'it\\'s'; get(ref(db, 'meletes'));",
    's.js': "child(ref(db), 'meletes').update(v);",
    't.js': "onValue(ref(db, '/meletes'), f);",
  };
  assert.deepEqual(xristes(arxeia, 'meletes'),
    ['a.js', 'b.mjs', 'd.js', 'e.js', 'h.js', 'i.js', 'j.js', 'k.js', 'l.js', 'm.js', 'n.js', 'o.js', 'p.js', 'q.html', 'r.js', 's.js', 't.js']);
  assert.deepEqual(grafeis(arxeia, 'meletes'), ['b.mjs', 'e.js', 'i.js', 'm.js', 'n.js', 'o.js', 's.js']);
  assert.deepEqual(grafeis(arxeia, 'montela'), []);
  assert.deepEqual(xristes(arxeia, 'montela'), ['f.js']);
  assert.equal(katigoria('ifc: x'), 'ifc');
  assert.equal(katigoria('χωρίς κατηγορία'), undefined);
});

test('ADR-0002: kliseisDiktyou και onomataJson πιάνουν κάθε φόρτωση, όχι σχόλια', () => {
  const k = (keimeno, a = 'x.js') => [kliseisDiktyou(a, keimeno), onomataJson(a, keimeno)];
  assert.deepEqual(k("const d = await (await fetch('./xeropoiito.json')).json();"), [1, ['xeropoiito.json']]);
  assert.deepEqual(k('const f = fetch; f(`${base}/a.json`);'), [1, ['a.json']]);
  assert.deepEqual(k("const x = new XMLHttpRequest(); x.open('GET', u + '.json');"), [1, ['.json']]);
  assert.deepEqual(k("const d = await import('./d.json', { with: { type: 'json' } });"), [1, ['d.json']]);
  assert.deepEqual(k("new EventSource(u); new WebSocket(u); window.fetch(u);"), [3, []]);
  assert.deepEqual(k('const t = `τιμή: ${await (await fetch(u)).text()} μέσα σε template`;'), [1, []]);
  assert.deepEqual(k("// fetch('./a.json')\n/* XMLHttpRequest */ const s = 'fetch'; const prefetch = 1;"), [0, []]);
  assert.deepEqual(k('<script>fetch("b.json")</script><p>fetch("c.json")</p>', 'x.html'), [1, ['b.json']]);
});

test('ADR-0002: κάθε κλάδος της βάσης έχει κατηγορία, και ο κατάλογος δεν έχει περιττούς', () => {
  const kanones = JSON.parse(readFileSync(join(RIZA, 'database.rules.json'), 'utf8')).rules;
  const kladoi = Object.keys(kanones).filter(k => !k.startsWith('.')).sort();
  assert.deepEqual(kladoi, Object.keys(KLADOI).sort(), 'νέος κλάδος θέλει κατηγορία στο KLADOI· περιττός φεύγει');
  for (const [r, logos] of Object.entries(KLADOI)) {
    assert.ok(['ifc', 'μεταβατικό', 'εφαρμογής'].includes(katigoria(logos)), `${r}: άγνωστη κατηγορία`);
    assert.ok(logos.length > katigoria(logos).length + 10, `${r}: λείπει ο λόγος`);
  }
  const metavatika = kladoiKatigorias(KLADOI, 'μεταβατικό');
  assert.ok(metavatika.length <= ANOTATO_METAVATIKON, `μεταβατικοί κλάδοι: ${metavatika.join(', ')}`);
  assert.deepEqual(Object.keys(METAVATIKOI_XRISTES).sort(), metavatika);
  assert.deepEqual(Object.keys(GRAFEIS_IFC).sort(), kladoiKatigorias(KLADOI, 'ifc'));
});

test('ADR-0002: τους μεταβατικούς χειροποίητους κλάδους τους αγγίζουν μόνο οι καταγεγραμμένες εξαιρέσεις', () => {
  const arxeia = kodikas();
  const exaireseis = Object.values(METAVATIKOI_XRISTES).flatMap(x => Object.entries(x));
  assert.ok(exaireseis.length <= ANOTATO_METAVATIKON_XRISTON,
    `εξαιρέσεις ${exaireseis.length} > ${ANOTATO_METAVATIKON_XRISTON}: το όριο μόνο μειώνεται`);
  for (const [a, logos] of exaireseis) {
    assert.ok(existsSync(join(RIZA, a)), `${a}: δεν υπάρχει πια· βγάλ' το από τη λίστα`);
    assert.ok(logos.length > 15, `${a}: λείπει ο λόγος της εξαίρεσης`);
  }
  for (const [riza, lista] of Object.entries(METAVATIKOI_XRISTES)) {
    assert.deepEqual(xristes(arxeia, riza), Object.keys(lista).sort(),
      `${riza}: νέα λειτουργία δεν διαβάζει χειροποίητο αρχείο (ό,τι λείπει μπαίνει στο IFC)· όποιος έφυγε, φεύγει και από τη λίστα`);
  }
  for (const a of Object.keys(arxeia).filter(x => x.startsWith('public/v3/'))) {
    for (const riza of Object.keys(METAVATIKOI_XRISTES)) assert.deepEqual(xristes({ [a]: arxeia[a] }, riza), [], `${a}: ${riza}`);
  }
});

test('ADR-0002: το public φορτώνει από το δίκτυο μόνο στα καταγεγραμμένα σημεία', () => {
  const arxeia = kodikas();
  const pragmatika = {};
  for (const a of Object.keys(arxeia).filter(x => x.startsWith('public/'))) {
    const n = kliseisDiktyou(a, arxeia[a]);
    if (n) pragmatika[a] = n;
  }
  const dilomena = Object.fromEntries(Object.entries(DIKTYO_PUBLIC).map(([a, { kliseis }]) => [a, kliseis]));
  assert.deepEqual(pragmatika, dilomena,
    'νέα φόρτωση από το δίκτυο θέλει απόφαση (ADR-0002: τα δεδομένα του κτιρίου μόνο από το IFC)· όποια έφυγε, φεύγει και από τη λίστα');
  for (const [a, { logos }] of Object.entries(DIKTYO_PUBLIC)) assert.ok(logos.length > 15, `${a}: λείπει ο λόγος`);
});

test('ADR-0002: κάθε .json του public έχει κατηγορία, και κανένα νέο χειροποίητο', () => {
  const arxeia = kodikas();
  const onomata = new Set();
  for (const a of Object.keys(arxeia).filter(x => x.startsWith('public/'))) {
    for (const o of onomataJson(a, arxeia[a])) onomata.add(o);
  }
  assert.deepEqual([...onomata].sort(), Object.keys(JSON_PUBLIC).sort(),
    'νέο αρχείο .json στο public θέλει κατηγορία (ifc, παραγόμενο, υποδομής, μεταβατικό)· όποιο έφυγε, φεύγει και από τη λίστα');
  for (const [o, logos] of Object.entries(JSON_PUBLIC)) {
    assert.ok(['ifc', 'παραγόμενο', 'υποδομής', 'μεταβατικό'].includes(katigoria(logos)), `${o}: άγνωστη κατηγορία`);
    if (katigoria(logos) === 'παραγόμενο') {
      const script = /scripts\/[\w.]+\.mjs/.exec(logos)?.[0];
      assert.ok(script && lexeisArxeiou(script, arxeia[script] ?? '').symvoloseires.includes(o), `${o}: ποιο script το γράφει;`);
    }
  }
  const xeiropoiita = Object.keys(JSON_PUBLIC).filter(o => katigoria(JSON_PUBLIC[o]) === 'μεταβατικό');
  assert.ok(xeiropoiita.length <= ANOTATO_XEIROPOIITON_JSON,
    `χειροποίητα .json: ${xeiropoiita.join(', ')}· νέα λειτουργία δεν διαβάζει χειροποίητο αρχείο, το όριο μόνο μειώνεται`);
});

/** Ο κλάδος του μοντέλου έχει έναν κοινό γραφέα. Ποιο script τον καλεί, και σε ποιο αρχείο μπαίνει το sha256: το πλήρες μοντέλο και το πρόχειρο (απόφαση στο ADR-0044). */
const KALOUN_GRAFEA_MONTELOU = Object.freeze({ 'scripts/montela.mjs': 'scripts/montela.mjs', 'scripts/proxeiro.mjs': 'scripts/proxeiro_paketo.mjs' });

test('ADR-0002: στους κλάδους του IFC γράφουν μόνο τα script που ανεβάζουν με sha256 της πηγής', () => {
  const arxeia = kodikas();
  for (const [riza, lista] of Object.entries(GRAFEIS_IFC)) {
    assert.deepEqual(grafeis(arxeia, riza), [...lista].sort(), `${riza}: νέος γραφέας θέλει απόφαση`);
    const kaloun = riza === 'montela' ? Object.values(KALOUN_GRAFEA_MONTELOU) : lista;
    if (kaloun !== lista) {
      const pragmatika = Object.keys(arxeia).filter(a => !a.includes('__tests__') && !lista.includes(a) && lexeisArxeiou(a, arxeia[a]).symvoloseires.some(x => /(^|\/)vasi_montelou\.mjs$/.test(x)));
      assert.deepEqual(pragmatika.sort(), Object.keys(KALOUN_GRAFEA_MONTELOU), 'νέο script που γράφει στο μοντέλο θέλει απόφαση');
    }
    for (const a of kaloun) {
      const { kodikas: k, symvoloseires } = lexeisArxeiou(a, arxeia[a]);
      assert.ok([k, ...symvoloseires].some(x => /\bsha256?\b/.test(x)), `${a}: δεν βάζει sha256`);
    }
  }
});

test('ADR-0002: οι δηλωμένοι αναγνώστες των κλάδων του IFC τους αναφέρουν και ΔΕΝ γράφουν', () => {
  const arxeia = kodikas();
  for (const [riza, lista] of Object.entries(ANAGNOSTES_IFC)) {
    assert.ok(riza in GRAFEIS_IFC, `${riza}: δεν είναι κλάδος του IFC`);
    for (const a of lista) {
      assert.ok(xristes(arxeia, riza).includes(a), `${a}: δηλωμένος αναγνώστης που δεν διαβάζει το ${riza}`);
      assert.ok(!grafeis(arxeia, riza).includes(a), `${a}: δηλωμένος αναγνώστης που γράφει στο ${riza}`);
      assert.ok(!GRAFEIS_IFC[riza].includes(a), `${a}: και γραφέας και αναγνώστης`);
    }
  }
});
