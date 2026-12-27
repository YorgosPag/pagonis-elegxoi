// Χιλιοστά: ο έλεγχος του αποτελέσματος, τα βήματα, το CSV, το ανέβασμα (scripts/xiliosta.mjs) και οι κανόνες της βάσης.
// Τα δεδομένα (xiliosta_fantastika.json) είναι η έξοδος της εντολής `xiliosta` του pagonis-bim πάνω στο φανταστικό παράδειγμά
// της (ADR-0007): όλοι οι αριθμοί επινοημένοι. Ψεύτικο firebase στο PATH, καμία σύνδεση.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { EIKONIDIA } from '../../public/v3/eikonidia/sprite.js';
import { MITROO } from '../../public/v3/mitroo_entolon.js';
import { ENTOLES_XILIOSTON, EPILOGES, csv, grafi, kefalida, keliCsv, leptomereies, pinakesEpilogis, provoli, stiles, vimata, xorisPigi } from '../../public/xiliosta.js';
import { KATASTASEIS, ORIO_JSON, SIMANSI, diavaseApotelesma, elegxoi, lathiSximatos } from '../../public/xiliosta-koina.js';
import { etoimase, idia } from '../xiliosta.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const ana = p => readFileSync(join(REPO, p), 'utf8');
const F = JSON.parse(ana('scripts/__tests__/xiliosta_fantastika.json'));
const me = (onoma, f) => { const r = structuredClone(F[onoma]); f(r); return r; };
const P = (r, k) => r.pinakes.find(p => p.kodikos === k);
const META = { ekdosi: 'abc123', anevike: '27/12/26, 10:00' };

test('σχήμα: δεκτά και τα τρία αποτελέσματα της εντολής', () => {
  for (const [k, r] of Object.entries(F)) assert.deepEqual(lathiSximatos(r), [], k);
  assert.deepEqual(P(F.mazi, 'P1').grammes.map(g => g.xiliosta), [176, 136, 142, 130, 55, 113, 118, 130]);
});

test('σχήμα: λάθος πεδίο ονομάζεται, και καμία αντίφαση δεν περνά', () => {
  for (const [onoma, f, re] of [
    ['mazi', r => { r.ekdosi_sxhmatos = 2; }, /ekdosi_sxhmatos: περίμενα 1, βρήκα 2/],
    ['mazi', r => { delete r.simansi; }, /simansi/],
    ['mazi', r => { r.katastasi = 'teliko'; }, /katastasi/],
    ['mazi', r => { r.katastasi = 'toString'; }, /katastasi/],
    ['mazi', r => { r.pinakes[0].grammes[1].xiliosta = '136'; }, /pinakes\[0\]\.grammes\[1\].*xiliosta/],
    ['mazi', r => { r.pinakes[0].kodikos = 'P9'; }, /pinakes\[0\].*kodikos/],
    ['mazi', r => { r.katoikies[0].epipeda[0].kleisto_m2 = -1; }, /epipeda\[0\].*kleisto_m2/],
    ['mazi', r => { r.parametroi.k_exosti.timi = null; }, /parametroi\.k_exosti.*timi/],
    ['ellipes', r => { r.pinakes = structuredClone(F.xorista.pinakes); }, /ελλιπές αποτέλεσμα δεν έχει χιλιοστά/],
    ['ellipes', r => { r.katastasi = 'protasi'; }, /«ellipes» ακριβώς όταν/],
    ['mazi', r => { r.pinakes.shift(); }, /λείπει ο P1/],
    ['mazi', r => { r.pinakes.push(r.pinakes[1]); }, /διπλός κωδικός/],
    ['mazi', r => { r.evrimata.push({ eidos: 'provlima', antikeimeno: 'x', pedio: 'y', keimeno: 'z' }); }, /δεν δηλώνεται/],
    ['mazi', r => { r.vasi_emvadou.kodikos = 'katharo'; }, /μόνο με μικτά/],
  ]) assert.match(lathiSximatos(me(onoma, f)).join('\n'), re);
  for (const x of [null, [], 'x', {}]) assert.equal(lathiSximatos(x).length, 1);
});

test('έλεγχοι: όλοι εντάξει στο παράδειγμα· κάθε χαλασμένο αποτέλεσμα απορρίπτεται ολόκληρο', () => {
  for (const k of ['mazi', 'xorista']) assert.ok(elegxoi(F[k]).every(e => e.ok === true), k);
  assert.deepEqual(elegxoi(F.ellipes).map(e => e.ok), [null, null, null, true, true]);
  for (const [onoma, f, re] of [
    ['mazi', r => { P(r, 'P1').grammes[0].xiliosta++; }, /Άθροισμα κάθε πίνακα/],
    ['mazi', r => { P(r, 'P2-Α').athroisma = 999; }, /Άθροισμα κάθε πίνακα/],
    ['mazi', r => { P(r, 'P1').grammes[0].kodikos = 'Α-1'; }, /Κάθε ιδιοκτησία μία φορά/],
    ['mazi', r => { P(r, 'P2-Α').grammes[0].kodikos = 'Β-0'; }, /Κάθε ιδιοκτησία μία φορά/],
    ['xorista', r => { r.apothikes[0].katoikia = 'Β-0'; }, /αποθήκη δεμένη/],
    ['xorista', r => { r.theseis[0].katoikia = 'ΑΠ-Α-1'; }, /θέση στάθμευσης σε αποθήκη/],
  ]) assert.throws(() => diavaseApotelesma(JSON.stringify(me(onoma, f))), re);
  const d = me('mazi', r => { r.evrimata.push({ eidos: 'proeidopoiisi', antikeimeno: 'P1', pedio: 'xiliosta', keimeno: 'ένα χιλιοστό διαφορά' }); });
  assert.equal(elegxoi(d).find(e => e.onoma === 'Ίση αξία, ίσα χιλιοστά').ok, null);
  assert.throws(() => diavaseApotelesma('{'), /μη έγκυρο JSON/);
});

test('πίνακες και στήλες: οι τιμές του αποτελέσματος, αποθήκη σε δική της γραμμή', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(e => pinakesEpilogis(F.xorista, e).map(p => p.kodikos)), [['P1'], ['P2-Α', 'P2-Β'], ['P3-Α', 'P3-Β'], [], []]);
  const p1 = P(F.xorista, 'P1'), st = stiles(F.xorista, p1), grammi = k => Object.fromEntries(st.map(s => [s.onoma, grafi(s.timi(p1.grammes.find(g => g.kodikos === k)), s.dekadika)]));
  const a = grammi('Α-1');
  assert.deepEqual([a['Κλειστό τ.μ.'], a['κ πρόσοψης'], a['Τελικό ‰'], a['Αποθήκη'], a['Θέση']], ['90', '1', '136', 'ΑΠ-Α-1', 'Θ-1']);
  const b = grammi('ΑΠ-Α-1');
  assert.deepEqual([b['Κλειστό τ.μ.'], b['κ αποθήκης'], b['Όροφος'], b['Αποθήκη']], ['6,5', '0,15', '—', 'δεμένη με Α-1']);
  assert.equal(stiles(F.mazi, { ...p1, n: 10000 }).find(s => s.entono).onoma, 'Τελικό στα 10000');
});

test('«Γιατί αυτός ο αριθμός»: τα βήματα δένουν με το αποτέλεσμα', () => {
  const v = (r, p, k) => vimata(r, P(r, p), P(r, p).grammes.find(g => g.kodikos === k)).map(x => x.keimeno).join('\n');
  const a = v(F.mazi, 'P1', 'Α-0');
  for (const k of ['60 τ.μ. × 0,9 = 54', 'ημιυπαίθριοι 10 × 0,3 + εξώστες 20 × 0,25 = 8', '[ 54 + 60 + 0,95 × 8 ] = 121,6', 'ΑΠ-Α-0: 8 τ.μ. × 0,15 = 1,2', '= 122,8', 'Πήρε ένα από όσα περίσσευαν']) assert.ok(a.includes(k), k);
  assert.match(v(F.mazi, 'P1', 'Α-2'), /ακέραιο 142, υπόλοιπο 0,\d+\. Μένει 142\./);
  assert.match(v(F.xorista, 'P1', 'ΑΠ-Α-1'), /^6,5 τ\.μ\. × 0,15 = 0,975/);
  assert.match(v(F.xorista, 'P1', 'Α-1'), /Θ-1: 12,5 τ\.μ\. × 0,15 = 1,875/);
  const an = P(F.xorista, 'P3-Α');
  assert.match(vimata(F.xorista, an, an.grammes[0])[0].pigi, /εξαίρεση/);
});

test('CSV: σήμανση και κατάσταση πάντα πάνω, ελληνικό Excel, κανένας τύπος από κείμενο', () => {
  const k = csv(F.mazi, 1, META), g = k.split('\r\n');
  assert.equal(g[0], `\uFEFF${SIMANSI}`);
  assert.ok(k.includes('Κατάσταση;Πρόταση προς έλεγχο'));
  const kef = g.findIndex(x => x.startsWith('Ιδιοκτησία;')), n = g[kef].split(';').indexOf('Τελικό ‰');
  assert.deepEqual(g.slice(kef + 1, kef + 9).map(x => x.split(';')[n]), ['176', '136', '142', '130', '55', '113', '118', '130']);
  assert.equal(g[kef + 9].split(';')[n], '1000');
  for (const e of [1, 2, 3, 4]) assert.equal(csv(F.ellipes, e, META), null);
  assert.match(csv(F.ellipes, 5, META), /Κατάσταση;Ελλιπές, δεν βγαίνουν χιλιοστά/);
  assert.deepEqual(['=1+1', '+a', '@x', '-1+cmd', '-1', 'α;β', 'α"β'].map(x => keliCsv(x)), ["'=1+1", "'+a", "'@x", "'-1+cmd", '-1', '"α;β"', '"α""β"']);
  assert.deepEqual([keliCsv(-1.5), keliCsv(null), keliCsv([])], ['-1,5', '', '']);
});

// ---------- σελίδα, με ελάχιστο ψεύτικο DOM ----------
function riza() {
  const doc = { createElement(tag) {
    const e = { tagName: tag, ownerDocument: doc, children: [], attrs: {}, dataset: {}, akroates: {}, className: '', textContent: '',
      setAttribute(k, v) { e.attrs[k] = v; }, append(...c) { e.children.push(...c); }, replaceChildren(...c) { e.children = c; }, addEventListener(t, f) { e.akroates[t] = f; } };
    return e;
  } };
  return doc.createElement('div');
}
const ola = e => [e, ...e.children.flatMap(ola)];
const keimeno = e => ola(e).map(x => x.textContent).filter(Boolean).join('\n');

test('σελίδα: σήμανση, τι λείπει, χωρίς πηγή, άνοιγμα του «Γιατί;»', () => {
  const k = riza(); kefalida(k, F.ellipes, META);
  for (const x of [`${SIMANSI}.`, 'Ελλιπές, δεν βγαίνουν χιλιοστά', 'Τι λείπει (3)', 'λείπει η πρόσοψη (δρόμοι ή ακάλυπτος)', 'abc123', '27/12/26, 10:00']) assert.ok(keimeno(k).includes(x), x);
  const p = riza(); provoli(p, F.ellipes, '1');
  assert.match(keimeno(p), /Δεν βγαίνει πίνακας χιλιοστών/);
  assert.doesNotMatch(keimeno(p), /Τελικό/);
  provoli(p, F.mazi, '1');
  const b = ola(p).filter(e => e.tagName === 'button');
  assert.equal(b.length, 8);
  assert.equal(b[0].attrs['aria-expanded'], 'false');
  b[0].akroates.click();
  assert.equal(b[0].attrs['aria-expanded'], 'true');
  assert.match(keimeno(p), /Μέσος συντελεστής ορόφου/);
  for (const e of Object.keys(EPILOGES)) for (const r of Object.values(F)) { const x = riza(); provoli(x, r, e); assert.ok(keimeno(x).length > 20); }
  const l = riza(); leptomereies(l, F.xorista);
  assert.ok(ola(l).some(e => e.className === 'k-sima k-sima--prosoxi' && e.textContent === 'χωρίς πηγή'));
  assert.deepEqual(['', 'χωρίς πηγή· ανενεργός', 'ΦΕΚ Β 1'].map(xorisPigi), [true, true, false]);
  assert.ok(Object.values(KATASTASEIS).every(x => !/τελικ/i.test(x.etiketa)));
});

test('σελίδα: ποτέ markup από δεδομένα, κανένα inline script, κάθε id υπάρχει, εντολές στο σχήμα του μητρώου', () => {
  const html = ana('public/xiliosta.html');
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)|\son[a-z]+=|<iframe|<object|<embed/i);
  for (const a of ['xiliosta.js', 'xiliosta-fortotis.js', 'xiliosta-koina.js']) {
    const k = ana(`public/${a}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(k, /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|document\.write|createContextualFragment/, a);
  }
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  for (const [, id] of ana('public/xiliosta-fortotis.js').matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.has(id), `λείπει το #${id}`);
  assert.match(html, /Δεν έχει ανέβει ακόμη πίνακας/);
  for (const x of ENTOLES_XILIOSTON) { assert.deepEqual(Object.keys(x), Object.keys(MITROO[0])); assert.ok(EIKONIDIA[x.eikonidio]); }
});

test('κανόνες: ίδια ανάγνωση με montela, καμία εγγραφή από client, κλειστό σχήμα, ίδιο όριο με τον κώδικα', () => {
  const R = JSON.parse(ana('database.rules.json')).rules, X = R.xiliosta.$ergo;
  assert.equal(X['.read'], R.montela.$ergo['.read']);
  assert.equal(X['.write'], false);
  assert.equal(R.xiliosta['.read'], undefined);
  assert.equal(X.$allo['.validate'], false);
  assert.ok(X.json['.validate'].includes(`length <= ${ORIO_JSON}`));
  const mera = new RegExp(/matches\(\/(.+)\/\)$/.exec(X.anevike['.validate'])[1]);
  assert.match(new Date().toISOString(), mera);
});

test('script: κείμενο αυτούσιο με sha256· --elegxos χωρίς σύνδεση· ανέβασμα = μία εγγραφή, ανάγνωση πίσω, σύγκριση', () => {
  const R = mkdtempSync(join(tmpdir(), 'xiliosta-cli-')), p = (...a) => join(R, ...a);
  try {
    for (const f of ['scripts', 'public', 'bin']) mkdirSync(p(f));
    const json = `${JSON.stringify(F.ellipes, null, 1)}\n`;
    writeFileSync(p('x.json'), json);
    const { eggrafi } = etoimase(p('x.json'), new Date('2026-01-31T10:00:00Z'));
    assert.deepEqual(eggrafi, { sha: createHash('sha256').update(json).digest('hex'), json, anevike: '2026-01-31T10:00:00.000Z' });
    assert.equal(idia(eggrafi, { ...eggrafi }), true);
    for (const x of [null, {}, { ...eggrafi, json: '' }, { ...eggrafi, z: 1 }]) assert.equal(idia(eggrafi, x), false);
    writeFileSync(p('kako.json'), JSON.stringify(me('mazi', r => { P(r, 'P1').grammes[0].xiliosta++; })));
    assert.throws(() => etoimase(p('kako.json')), /Άθροισμα/);
    assert.throws(() => etoimase(p('leipei.json')), /λείπει το αρχείο/);

    for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) copyFileSync(join(REPO, 'scripts', a), p('scripts', a));
    for (const a of ['arxeia.js', 'xiliosta-koina.js']) copyFileSync(join(REPO, 'public', a), p('public', a));
    cpSync(join(REPO, 'public/v3/kodikos_akinitou.js'), p('public/v3/kodikos_akinitou.js'), { recursive: true });
    writeFileSync(p('config.json'), JSON.stringify({ erga: { dokimi: { fakelos: R, xiliosta: p('x.json') }, kako: { fakelos: R, xiliosta: p('kako.json') }, xoris: { fakelos: R } } }));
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
    const trexe = (...o) => spawnSync(process.execPath, [p('scripts/xiliosta.mjs'), ...o],
      { cwd: R, encoding: 'utf8', timeout: 60_000, env: { ...process.env, PAGONIS_CONFIG: undefined, [PATH]: p('bin') + delimiter + process.env[PATH], PSEYTIKO: R } });

    let r = trexe('dokimi', '--elegxos');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /Ελλιπές[\s\S]*λείπει Α-1: [\s\S]*Δεν ανέβηκε τίποτα/);
    assert.equal(trexe('kako').status, 1);
    assert.equal(existsSync(p('kliseis.txt')), false, 'ούτε ο έλεγχος ούτε το λάθος αρχείο αγγίζουν τη βάση');
    r = trexe('dokimi');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(readFileSync(p('kliseis.txt'), 'utf8'), 'database:set /xiliosta/dokimi\ndatabase:get /xiliosta/dokimi\n');
    assert.equal(JSON.parse(readFileSync(p('vasi.json'), 'utf8')).json, json);
    writeFileSync(p('allagmeni'), '');
    assert.match(trexe('dokimi').stderr, /Η βάση ΔΙΑΦΕΡΕΙ/);
    assert.match(trexe('xoris').stderr, /δεν έχει "xiliosta"/);
    assert.match(trexe('dokimi', '--allo').stderr, /Άγνωστη επιλογή/);
  } finally { rmSync(R, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
});
