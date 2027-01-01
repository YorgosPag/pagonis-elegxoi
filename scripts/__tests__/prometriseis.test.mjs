// Προμετρήσεις (ADR-0049): ο έλεγχος του αρχείου, τι γράφει η σελίδα, το ανέβασμα (scripts/prometriseis.mjs) και οι κανόνες της βάσης.
// Φανταστικά δεδομένα (prometriseis_fantastika.mjs). Ψεύτικο firebase στο PATH, καμία σύνδεση.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { ENTOLES_PROMETRISEON, posotita, selidaPrometriseon } from '../../public/prometriseis.js';
import { KATASTASEIS, ORIO_JSON, SIMANSI, diavasePrometriseis, lathiSximatos, metrisi } from '../../public/prometriseis-koina.js';
import { EIKONIDIA } from '../../public/v3/eikonidia/sprite.js';
import { MITROO } from '../../public/v3/mitroo_entolon.js';
import { etoimase, idia } from '../prometriseis.mjs';
import { fantastiko, sha } from './prometriseis_fantastika.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const ana = p => readFileSync(join(REPO, p), 'utf8');
const me = f => { const r = fantastiko(); f(r); return r; };

test('το «πλευρών» δεν είναι ποσό', () => assert.deepEqual(lathiSximatos(me(r => { r.grammes[0].kanonas = 'Άθροισμα πλευρών.'; })), []));
const leipei = g => Object.assign(g, { kathari: null, paraggelia: null, katastasi: 'leipei', logos: 'Φανταστικός λόγος', to_dinei: 'μελετητής' });
const G = (r, onoma) => r.grammes.find(g => g.onoma === onoma);

test('σχήμα: δεκτό το φανταστικό αρχείο, και κάθε κατάσταση έχει λέξη', () => {
  const r = diavasePrometriseis(JSON.stringify(fantastiko()));
  assert.equal(metrisi(r.grammes), '5 μετρημένες · 1 ενδεικτική · 1 λείπει');
  assert.equal(metrisi([]), 'καμία ποσότητα');
});

for (const [onoma, f, re] of [
  ['μηδέν στη θέση αυτού που λείπει', r => { G(r, 'Κόλλα').kathari = 0; }, /λείπει ή δεν στέκει: kathari/],
  ['λείπει, αλλά έχει αριθμό', r => { G(r, 'Κόλλα').kathari = 5; }, /«Λείπει» με ποσότητα 5/],
  ['μετρημένη χωρίς αριθμό', r => { G(r, 'Μπετό σε κολόνες').kathari = null; }, /«Μετρημένη» με ποσότητα null/],
  ['παραγγελία για κάτι που λείπει', r => { G(r, 'Κόλλα').paraggelia = { posotita: 3, monada: 'kg', syskevasia: null, paradoxes: [] }; }, /παραγγελία χωρίς μετρημένη ποσότητα/],
  ['λείπει χωρίς λόγο', r => { G(r, 'Κόλλα').logos = null; }, /δεν γράφει τον λόγο/],
  ['λείπει χωρίς να λέει ποιος το δίνει', r => { G(r, 'Κόλλα').to_dinei = null; }, /δεν γράφει ποιος το δίνει/],
  ['ενδεικτική χωρίς λόγο', r => { r.grammes[4].logos = null; }, /δεν γράφει τον λόγο/],
  ['παραγγελία κάτω από τη μετρημένη', r => { r.grammes[0].paraggelia.posotita = 1200; }, /παραγγελία 1200 κάτω από τη μετρημένη/],
  ['άγνωστη παραδοχή', r => { r.grammes[0].paraggelia.paradoxes = ['alli']; }, /άγνωστη παραδοχή alli/],
  ['άγνωστη εργασία', r => { r.grammes[0].ergasia = 'dapeda'; }, /άγνωστη εργασία mpeta\/dapeda/],
  ['άγνωστο κτίριο', r => { r.grammes[0].ktirio = 'T9'; }, /άγνωστο κτίριο T9/],
  ['άγνωστος όροφος', r => { r.grammes[1].orofos = '09'; }, /άγνωστος όροφος 09/],
  ['διπλή γραμμή', r => { r.grammes.push(r.grammes[3]); }, /διπλή γραμμή/],
  ['μετρημένο μόνο ανά όροφο', r => { r.grammes.splice(0, 1); }, /^grammes\[0\] Μπετό πλάκας: έχει γραμμή ορόφου χωρίς γραμμή για όλο το κτίριο\ngrammes\[1\] Μπετό πλάκας: έχει/],
  ['λείπει μόνο σε έναν όροφο', r => { G(r, 'Κόλλα').orofos = '01'; }, /^grammes\[6\] Κόλλα: έχει γραμμή ορόφου χωρίς γραμμή για όλο το κτίριο$/],
  ['όλες οι γραμμές ανά όροφο', r => { r.grammes = r.grammes.filter(g => g.orofos !== null); }, /χωρίς γραμμή για όλο το κτίριο/],
  ...[['άλλο συνεργείο', { synergeio: 'plakas', ergasia: 'dapeda' }], ['άλλη εργασία', { ergasia: 'orthia' }], ['άλλο κτίριο', { ktirio: 'T2' }], ['άλλο όνομα', { onoma: 'Άλλο μπετό' }], ['άλλη μονάδα', { monada: 'm²' }]]
    .map(([ti, allo]) => [`το σύνολο είναι για ${ti}`, r => { Object.assign(r.grammes[0], allo); }, /^grammes\[1\] Μπετό πλάκας: έχει γραμμή ορόφου χωρίς γραμμή για όλο το κτίριο/m]),
  ['λείπει ένας όροφος, το σύνολο «μετρημένη»', r => { leipei(r.grammes[2]); }, /^grammes\[2\] Μπετό πλάκας: λείπει στον όροφο 01, αλλά το σύνολο του κτιρίου γράφεται μόνο «Μετρημένη»$/],
  ['λείπει ένας όροφος, ενδεικτικό το σύνολο άλλου κτιρίου', r => { leipei(r.grammes[2]); r.grammes.push({ ...r.grammes[0], ktirio: 'T2', katastasi: 'endeiktiki', logos: 'x' }); }, /^grammes\[2\] Μπετό πλάκας: λείπει στον όροφο 01/],
  ['πεδίο τιμής', r => { r.grammes[0].timi = 80; }, /άγνωστο πεδίο: timi/],
  ['πεδίο προμηθευτή', r => { r.promitheftis = 'x'; }, /άγνωστο πεδίο: promitheftis/],
  ['ποσό μέσα σε κείμενο', r => { r.grammes[4].logos = 'περίπου 80 €/m³'; }, /ποσό ή προσφορά μέσα σε κείμενο/],
  ['ποσό με λέξη', r => { r.grammes[4].logos = 'περίπου 80 ευρώ'; }, /ποσό ή προσφορά μέσα σε κείμενο/],
  ['προσφορά μέσα σε παραδοχή', r => { r.paradoxes.fyra.pigi = 'Προσφορά 12'; }, /ποσό ή προσφορά μέσα σε κείμενο/],
  ['παλιά έκδοση σχήματος', r => { r.ekdosi_sximatos = 0; }, /περίμενα 1, βρήκα 0/],
]) test(`έλεγχος: ${onoma} → απορρίπτεται`, () => assert.match(lathiSximatos(me(f)).join('\n'), re));

for (const [onoma, f] of [
  ['ενδεικτικό σύνολο', r => { Object.assign(r.grammes[0], { katastasi: 'endeiktiki', logos: 'Λείπει ο 1ος' }); }],
  ['το σύνολο λείπει και αυτό', r => { leipei(r.grammes[0]); }],
  ['δίπλα στο μετρημένο σύνολο και γραμμή που λείπει', r => { r.grammes.push(leipei({ ...r.grammes[0] })); }],
]) test(`έλεγχος: λείπει ένας όροφος, ${onoma} → δεκτό, και η αρχική εικόνα το δείχνει`, () => {
  const r = me(x => { leipei(x.grammes[2]); f(x); });
  assert.deepEqual(lathiSximatos(r), []);
  const { s, grammes } = selida(r); s.anoixeOla();
  assert.ok(grammes().some(t => t.startsWith('Μπετό πλάκας') && /Ενδεικτική|Λείπει$/.test(t)));
});
test('έλεγχος: ενδεικτικός όροφος με μετρημένο σύνολο → δεκτό, ο κανόνας αφορά μόνο ό,τι λείπει', () => assert.deepEqual(lathiSximatos(me(r => { Object.assign(r.grammes[2], { katastasi: 'endeiktiki', logos: 'x' }); })), []));

test('έλεγχος: ό,τι δεν είναι JSON απορρίπτεται, και τα πολλά λάθη δεν γεμίζουν την οθόνη', () => {
  assert.throws(() => diavasePrometriseis('{'), /μη έγκυρο JSON/);
  assert.match(lathiSximatos([])[0], /δεν είναι αντικείμενο/);
  assert.throws(() => diavasePrometriseis(JSON.stringify(me(r => { r.grammes = Array.from({ length: 30 }, () => ({})); }))), /και άλλα 18$/);
});

test('ποσότητες: κόμμα για δεκαδικά, τελεία για χιλιάδες, η μονάδα δίπλα', () => {
  assert.deepEqual([posotita(1234.56, 'm³'), posotita(66, 'κουτιά'), posotita(9.5, 'm²')], ['1.234,56 m³', '66 κουτιά', '9,5 m²']);
});

// ---------- σελίδα σε ψεύτικο DOM ----------
function riza() {
  const doc = { createElement(tag) {
    const e = { tagName: tag, children: [], dataset: {}, className: '', textContent: '', hidden: false, attrs: {}, on: {}, ownerDocument: doc,
      append(...x) { e.children.push(...x); }, prepend(...x) { e.children.unshift(...x); }, replaceChildren(...x) { e.children = x; },
      setAttribute(k, v) { e.attrs[k] = v; }, addEventListener(k, f) { e.on[k] = f; } };
    return e;
  } };
  return doc.createElement('div');
}
const ola = e => [e, ...e.children.flatMap(ola)];
const orata = e => (e.hidden ? [] : [e, ...e.children.flatMap(orata)]);
const keimeno = e => orata(e).map(x => x.textContent).filter(Boolean).join('\n');
function selida(r = fantastiko(), search = '?ergo=dokimi') {
  const k = riza(); let q = search;
  const s = selidaPrometriseon(k, r, { meta: { ekdosi: 'abc123', anevike: '01/02/30' }, search: () => q, allaxe: x => { q = x; } });
  return { k, s, q: () => q, grammes: () => orata(k).filter(e => e.className === 'pm-grammi').map(keimeno), koumpi: re => ola(k).find(e => e.tagName === 'button' && re.test(keimeno(e))) };
}

test('σελίδα: πρώτα η σήμανση· ανοίγει με ολόκληρο το κτίριο, τα συνεργεία κλειστά', () => {
  const { k, s, grammes } = selida();
  assert.equal(keimeno(k.children[0]), `${SIMANSI}.`);
  assert.match(keimeno(k), /Όλο το κτίριο: 3 μετρημένες · 1 ενδεικτική · 1 λείπει\./);
  assert.deepEqual(grammes(), []);
  s.anoixeOla();
  assert.equal(grammes().length, 5, 'πριν από την εκτύπωση ανοίγουν όλα');
  assert.equal(grammes().some(t => /Υπόγειο|1ος/.test(t)), false, 'όροφοι και σύνολο ποτέ μαζί');
});

test('σελίδα: ό,τι λείπει γράφεται «λείπει» με λόγο και ποιος το δίνει, ποτέ μηδέν', () => {
  const { s, grammes } = selida();
  s.anoixeOla();
  assert.equal(grammes().find(t => t.startsWith('Κόλλα')), ['Κόλλα', 'Δεν έχει επιλεγεί προϊόν', 'Το δίνει: τεχνικό φύλλο', 'Κτίριο Τ1 · Όλο το κτίριο', 'λείπει', '—', KATASTASEIS.leipei.etiketa].join('\n'));
  assert.match(grammes().find(t => t.startsWith('Πλακάκι')), /91,5 m²\n66 κουτιά\nκουτί 1,5 m²\nΜετρημένη/);
});

test('σελίδα: επιλογή ορόφου αντικαθιστά το σύνολο, μένει στη διεύθυνση, και «Όλο το κτίριο» το γυρίζει', () => {
  const { q, koumpi, grammes, k } = selida();
  koumpi(/^1ος \(/).on.click();
  assert.equal(q(), '?ergo=dokimi&f_orofos=01');
  assert.deepEqual(grammes().map(t => t.split('\n').slice(0, 3)), [['Μπετό πλάκας', 'Κτίριο Τ1 · 1ος', '234,06 m³']], 'ένα συνεργείο ανοίγει μόνο του');
  assert.match(keimeno(k), /φανταστική φύρα: 7 %\. Πηγή: χωρίς πηγή/);
  koumpi(/^Υπόγειο \(/).on.click();
  assert.equal(grammes().length, 2);
  koumpi(/^Όλο το κτίριο \(/).on.click();
  assert.equal(q(), '?ergo=dokimi');
  assert.equal(koumpi(/^Όλο το κτίριο \(/).attrs['aria-pressed'], 'true');
});

test('σελίδα: σύνδεσμος με φίλτρα ανοίγει φιλτραρισμένος· ο καθαρισμός τα σβήνει· μοντέλο που λείπει γράφεται πάνω', () => {
  const { k, q, koumpi, grammes } = selida(me(r => { r.montela_leipoyn = ['T2.ifc']; }), '?ergo=dokimi&f_katastasi=leipei&f_ktirio=allo');
  assert.deepEqual(grammes().map(t => t.split('\n')[0]), ['Κόλλα']);
  assert.match(keimeno(k.children[1]), /Λείπουν: T2\.ifc/);
  assert.equal(k.children[1].attrs.role, 'alert');
  koumpi(/^Καθαρισμός φίλτρων$/).on.click();
  assert.equal(q(), '?ergo=dokimi');
});

test('σελίδα: ποτέ markup από δεδομένα, κανένα inline script, κάθε id υπάρχει, εντολές στο σχήμα του μητρώου', () => {
  const html = ana('public/prometriseis.html');
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)|\son[a-z]+=|<iframe|<object|<embed/i);
  for (const a of ['prometriseis.js', 'prometriseis-fortotis.js', 'prometriseis-koina.js']) {
    const k = ana(`public/${a}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(k, /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|document\.write|createContextualFragment/, a);
  }
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  for (const [, id] of ana('public/prometriseis-fortotis.js').matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.has(id), `λείπει το #${id}`);
  for (const x of ENTOLES_PROMETRISEON) { assert.deepEqual(Object.keys(x), Object.keys(MITROO[0])); assert.ok(EIKONIDIA[x.eikonidio]); }
  assert.doesNotMatch(ana('public/prometriseis-koina.js'), /^import /m, 'ο έλεγχος τρέχει μόνος του, σε σελίδα και script');
});

test('κανόνες: διαβάζουν μόνο τα μέλη του έργου, κανείς client δεν γράφει, κλειστό σχήμα, ίδιο όριο με τον κώδικα', () => {
  const R = JSON.parse(ana('database.rules.json')).rules, X = R.prometriseis.$ergo;
  assert.deepEqual([X['.read'], X['.write'], X.$allo['.validate']], [R.montela.$ergo['.read'], false, false]);
  assert.deepEqual([R.prometriseis['.read'], R.prometriseis['.write']], [undefined, undefined]);
  assert.ok(X.json['.validate'].includes(`length <= ${ORIO_JSON}`));
});

test('script: κείμενο αυτούσιο με sha256· --elegxos χωρίς σύνδεση· ανέβασμα = μία εγγραφή, ανάγνωση πίσω, σύγκριση', () => {
  const R = mkdtempSync(join(tmpdir(), 'prometriseis-cli-')), p = (...a) => join(R, ...a);
  try {
    for (const f of ['scripts', 'public', 'bin']) mkdirSync(p(f));
    const json = `${JSON.stringify(fantastiko(), null, 1)}\n`;
    writeFileSync(p('x.json'), json);
    const { eggrafi } = etoimase(p('x.json'), new Date('2030-02-01T10:00:00Z'));
    assert.deepEqual(eggrafi, { sha: sha(json), json, anevike: '2030-02-01T10:00:00.000Z' });
    assert.equal(idia(eggrafi, { ...eggrafi }), true);
    for (const x of [null, {}, { ...eggrafi, json: '' }, { ...eggrafi, z: 1 }]) assert.equal(idia(eggrafi, x), false);
    writeFileSync(p('kako.json'), JSON.stringify(me(r => { G(r, 'Κόλλα').kathari = 5; })));
    assert.throws(() => etoimase(p('kako.json')), /προμετρήσεις: grammes\[6\] Κόλλα/);
    assert.throws(() => etoimase(p('leipei.json')), /λείπει το αρχείο/);

    for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) copyFileSync(join(REPO, 'scripts', a), p('scripts', a));
    for (const a of ['arxeia.js', 'prometriseis-koina.js']) copyFileSync(join(REPO, 'public', a), p('public', a));
    cpSync(join(REPO, 'public/v3/kodikos_akinitou.js'), p('public/v3/kodikos_akinitou.js'), { recursive: true });
    writeFileSync(p('config.json'), JSON.stringify({ erga: { dokimi: { fakelos: R, prometriseis: p('x.json') }, kako: { fakelos: R, prometriseis: p('kako.json') }, xoris: { fakelos: R } } }));
    writeFileSync(p('bin/pseytiko.mjs'), `import { appendFileSync, copyFileSync, existsSync, writeFileSync } from 'node:fs';
const [entoli, diadromi, arxeio] = process.argv.slice(2), D = process.env.PSEYTIKO + '/';
appendFileSync(D + 'kliseis.txt', entoli + ' ' + diadromi + '\\n');
if (entoli === 'database:set') copyFileSync(arxeio, D + 'vasi.json');
if (entoli === 'database:get') { const o = process.argv[process.argv.indexOf('--output') + 1]; if (existsSync(D + 'allagmeni')) writeFileSync(o, '{}'); else copyFileSync(D + 'vasi.json', o); }
`);
    writeFileSync(p('bin/firebase.cmd'), `@"${process.execPath}" "%~dp0pseytiko.mjs" %*\r\n`);
    writeFileSync(p('bin/firebase'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/pseytiko.mjs" "$@"\n`);
    chmodSync(p('bin/firebase'), 0o755);
    const PATH = Object.keys(process.env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH';
    const trexe = (...o) => spawnSync(process.execPath, [p('scripts/prometriseis.mjs'), ...o],
      { cwd: R, encoding: 'utf8', timeout: 60_000, env: { ...process.env, PAGONIS_CONFIG: undefined, [PATH]: p('bin') + delimiter + process.env[PATH], PSEYTIKO: R } });

    let r = trexe('dokimi', '--elegxos');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /7 γραμμές · Προμελέτη[\s\S]*Κτίριο Τ1: 3 μετρημένες · 1 λείπει[\s\S]*Δεν ανέβηκε τίποτα/);
    assert.equal(trexe('kako').status, 1);
    assert.equal(existsSync(p('kliseis.txt')), false, 'ούτε ο έλεγχος ούτε το λάθος αρχείο αγγίζουν τη βάση');
    r = trexe('dokimi');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(readFileSync(p('kliseis.txt'), 'utf8'), 'database:set /prometriseis/dokimi\ndatabase:get /prometriseis/dokimi\n');
    assert.equal(JSON.parse(readFileSync(p('vasi.json'), 'utf8')).json, json);
    writeFileSync(p('allagmeni'), '');
    assert.match(trexe('dokimi').stderr, /Η βάση ΔΙΑΦΕΡΕΙ/);
    assert.match(trexe('xoris').stderr, /δεν έχει "prometriseis"/);
    assert.match(trexe('dokimi', '--allo').stderr, /Άγνωστη επιλογή/);
  } finally { rmSync(R, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
});
