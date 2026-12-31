// Σχέδια άδειας: το σχήμα του ευρετηρίου, οι έλεγχοι των SVG, το ανέβασμα (scripts/sxedia.mjs), ο προβολέας, η λίστα και οι
// κανόνες της βάσης. Συνθετικά δεδομένα (ADR-0007), ψεύτικο firebase στο PATH, καμία σύνδεση.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { afterEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

import { EIDI, KATASTASEIS, ORIO_INDEX, ORIO_SVG, SXEDIO_ID, aitiaArnisisSvg, diastaseisSvg, egkyroId, elegxosIndex, metrisi, omades } from '../../public/sxedia-koina.js';
import { imerominiaKeimeno } from '../../public/leptomereies-koina.js';
import { cssEktyposis, ENTOLES_SXEDION, lista, SELIDA_ADEIAS, stoixeia, titlosSxediou } from '../../public/sxedia.js';
import { EIKONIDIA } from '../../public/v3/eikonidia/sprite.js';
import { MITROO } from '../../public/v3/mitroo_entolon.js';
import { dyoDaktyla, metakinise, neoMegethos, oriaFyllou, prosarmogi } from '../../public/sxedia-provoleas.js';
import { kleidiFyllou } from '../../public/fyllo_vasis.js';
import { ORIO_MNIMIS_MS, akeraioFyllo, diafores, etoimase, mnimiEpalithefsis, partides, sxedioAnevasmatos, xamenaKataskevis } from '../sxedia.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const ana = p => readFileSync(join(REPO, p), 'utf8');
const sha = b => createHash('sha256').update(b).digest('hex');
const KL = svg => kleidiFyllou(sha(svg));   // το κλειδί του φύλλου στη βάση
const eggrafi = svg => ({ sha: sha(svg), svg: gzipSync(svg, { level: 9 }).toString('base64') });
const SVG = '<?xml version="1.0" encoding="UTF-8"?>\n<!-- δοκιμή -->\n<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><path d="M0 0L9 9"/><text>Σαλόνι</text></svg>';
const sxedio = (alla = {}, svg = SVG) => ({
  id: 'katopsi-1', eidos: 'katopsi', kodikos: 'Α-1', onoma: 'Κάτοψη δοκιμής', klimaka: '1:50', katastasi: 'etoimo', anatheorisi: '02',
  imerominia: '2026-01-31', pigi: 'συνθετικό μοντέλο', nomos: 'άρθρο δοκιμής', arxeio: 'katopsi_1.svg', sha256: sha(svg), bytes: Buffer.byteLength(svg), kataskevi: null, ...alla,
});
const leipei = (alla = {}) => sxedio({ id: 'tomi-1', eidos: 'tomi', kodikos: 'Τ-1', onoma: 'Τομή δοκιμής', katastasi: 'leipei',
  anatheorisi: null, imerominia: null, pigi: null, arxeio: null, sha256: null, bytes: null, ...alla });

const fakeloi = [];
afterEach(() => { for (const f of fakeloi.splice(0)) rmSync(f, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });
function fakelos(sxedia, arxeia = { 'katopsi_1.svg': SVG }) {
  const f = mkdtempSync(join(tmpdir(), 'sxedia-'));
  fakeloi.push(f);
  writeFileSync(join(f, 'sxedia_index.json'), JSON.stringify({ v: 1, sxedia }));
  for (const [a, k] of Object.entries(arxeia)) writeFileSync(join(f, a), k);
  return f;
}

// ---------- σχήμα ----------
test('ευρετήριο: δεκτό έτοιμο και «λείπει»· ό,τι λείπει γίνεται null· άγνωστα πεδία δεν περνούν', () => {
  const { sxedia, lathi } = elegxosIndex({ v: 1, sxedia: [sxedio({ allo: 1 }), { id: 't', eidos: 'tomi', kodikos: 'Τ', onoma: 'Τομή', katastasi: 'leipei' }] });
  assert.deepEqual(lathi, []);
  assert.deepEqual(sxedia[0], sxedio());
  assert.deepEqual(sxedia[1], leipei({ id: 't', kodikos: 'Τ', onoma: 'Τομή', klimaka: null, nomos: null }));
});

test('ευρετήριο: κάθε λάθος πεδίο ονομάζεται', () => {
  const lathos = alla => elegxosIndex({ v: 1, sxedia: [sxedio(alla)] }).lathi.join('\n');
  for (const [alla, re] of [
    [{ id: 'index' }, /μη έγκυρο id/], [{ id: 'a/b' }, /μη έγκυρο id/], [{ id: 'a.b' }, /μη έγκυρο id/], [{ id: '__proto__' }, /μη έγκυρο id/], [{ id: 7 }, /μη έγκυρο id/],
    [{ eidos: 'constructor' }, /άγνωστο eidos/], [{ katastasi: 'ok' }, /άγνωστη katastasi/], [{ kodikos: '' }, /kodikos/], [{ onoma: null }, /onoma/],
    [{ klimaka: 50 }, /klimaka/], [{ imerominia: '31/01/2026' }, /imerominia/], [{ imerominia: '2026-02-31' }, /imerominia/],
    [{ arxeio: '../a.svg' }, /arxeio/], [{ arxeio: 'f/a.svg' }, /arxeio/], [{ arxeio: 'f\\a.svg' }, /arxeio/], [{ arxeio: 'a.html' }, /arxeio/], [{ arxeio: null }, /arxeio/],
    [{ sha256: 'x' }, /sha256/], [{ bytes: 0 }, /bytes/], [{ bytes: ORIO_SVG }, /bytes/], [{ pigi: null }, /pigi/], [{ katastasi: 'leipei' }, /«leipei» σημαίνει/],
  ]) assert.match(lathos(alla), re, JSON.stringify(alla));
  assert.match(elegxosIndex({ v: 1, sxedia: [sxedio(), sxedio()] }).lathi.join(), /διπλό id/);
  for (const ix of [null, [], {}, { v: 2, sxedia: [] }, { v: 1 }]) assert.equal(elegxosIndex(ix).lathi.length, 1);
  assert.match(elegxosIndex({ v: 1, sxedia: [null] }).lathi.join(), /δεν είναι αντικείμενο/);
  assert.equal(elegxosIndex({ v: 1, sxedia: [sxedio({ arxeio: 'Κάτοψη ορόφου (2).svg' })] }).lathi.length, 0, 'ελληνικό όνομα αρχείου');
});

test('λίστα ανά είδος με τη σειρά της άδειας, και μέτρηση', () => {
  assert.deepEqual(Object.values(EIDI), ['Διάγραμμα κάλυψης & δόμησης', 'Τοπογραφικό', 'Περιβάλλων χώρος (στάθμευση, φύτευση)', 'Κατόψεις', 'Όψεις', 'Τομές', '3D απεικόνιση', 'Λεπτομέρειες']);
  const s = [leipei(), sxedio(), sxedio({ id: 'k2', katastasi: 'proxeiro' })];
  const o = omades(s);
  assert.equal(o.length, 8);
  assert.deepEqual(o.find(x => x.eidos === 'katopsi').sxedia.map(x => x.id), ['katopsi-1', 'k2']);
  assert.deepEqual(metrisi(s), { synolo: 3, etoimo: 1, proxeiro: 1, leipei: 1, keimeno: '1 από 3 έτοιμα' });
});

// ---------- SVG ----------
test('SVG: μέγεθος φύλλου από width / height ή viewBox', () => {
  assert.deepEqual(diastaseisSvg(SVG), { w: 420, h: 297, mm: [420, 297] });
  const d = diastaseisSvg('<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/x.dtd">\n<svg width=\'72pt\' height="1in">').mm;
  assert.ok(d.every(v => Math.abs(v - 25.4) < 1e-9));
  assert.deepEqual(diastaseisSvg('<svg width="100%" height="100%" viewBox="0,0 200,100">'), { w: 200, h: 100, mm: null });
  assert.equal(diastaseisSvg('<svg stroke-width="3">'), null, 'το stroke-width δεν είναι width');
  assert.equal(diastaseisSvg('<html><svg width="1" height="1"></html>'), null);
});

test('SVG: δεκτό το καθαρό· απορρίπτεται κώδικας, εξωτερική αναφορά, ξένη ρίζα', () => {
  const me = x => SVG.replace('<path', `${x}<path`);
  assert.equal(aitiaArnisisSvg(SVG), null);
  for (const k of [`${SVG}\r\n`, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 1"/>\n']) assert.equal(aitiaArnisisSvg(k), null, k.slice(-20));
  assert.equal(aitiaArnisisSvg(me('<use href="#a"/><image xlink:href="data:image/png;base64,AA=="/><text>τομή on a = 3</text>')), null);
  for (const [k, re] of [
    [me('<script>1</script>'), /script/], [me('<svg:script/>'), /script/], [me('<g onload="x()"/>'), /κώδικα/], [me('<g\nonclick = "x()"/>'), /κώδικα/],
    [me('<a href="javascript:x()"/>'), /κώδικα/], [me('<foreignObject/>'), /foreignObject/], [me('<image href="https://example.com/a.png"/>'), /εξωτερική/],
    [me('<image xlink:href="a.png"/>'), /εξωτερική/], [me('<use href="data:text/html,x"/>'), /εξωτερική/], ['<html></html>', /δεν είναι SVG/], ['', /δεν είναι SVG/],
    ['<!DOCTYPE svg [<!ENTITY a "b">]>' + SVG.slice(SVG.indexOf('<svg')), /δεν είναι SVG/], [SVG.replace(/ xmlns="[^"]*"/, ''), /xmlns/],
    [SVG.replace(/ (width|height|viewBox)="[^"]*"/g, ''), /διαστάσεις/],
    [`${SVG} <!-- </svg> -->`, /μετά το τέλος/], [`${SVG}<g/>`, /μετά το τέλος/], [`${SVG.replace(/>[^>]*<path[^]*/, '/>')}<!-- </svg> -->`, /μετά το τέλος/],
  ]) assert.match(aitiaArnisisSvg(k) ?? '', re, k.slice(0, 160));
});

// ---------- ανέβασμα ----------
test('script: ευρετήριο αυτούσιο, SVG συμπιεσμένο στο κλειδί του, με το sha256 του αρχείου· «λείπει» χωρίς εγγραφή· περισσευούμενο αρχείο = προειδοποίηση', () => {
  const bom = `\uFEFF${SVG.replaceAll('\n', '\r\n')}`;
  const r = etoimase(fakelos([sxedio({}, bom), leipei()], { 'katopsi_1.svg': bom, 'palio.svg': 'x' }));
  assert.deepEqual(Object.keys(r.dedomena), ['index', KL(bom)]);
  assert.deepEqual(r.dedomena[KL(bom)], eggrafi(bom));
  assert.equal(r.synolo, eggrafi(bom).svg.length, 'το όριο μετρά όσα μένουν στη βάση');
  assert.equal(sha(r.dedomena.index.json), r.dedomena.index.sha);
  assert.deepEqual(r.perissa, ['palio.svg']);
});

test('script: κάθε ασυμφωνία σταματά το ανέβασμα', () => {
  const pf = (sxedia, arxeia, re, o) => assert.throws(() => etoimase(fakelos(sxedia, arxeia), o), re);
  pf([sxedio()], {}, /katopsi_1\.svg: λείπει από τον φάκελο/);
  pf([sxedio()], { 'katopsi_1.svg': `${SVG} ` }, /bytes, το ευρετήριο γράφει/);
  pf([sxedio()], { 'katopsi_1.svg': SVG.replace('9 9', '8 8') }, /sha256/);
  const kako = SVG.replace('<path', '<script/><path');
  pf([sxedio({}, kako)], { 'katopsi_1.svg': kako }, /περιέχει script/);
  const latin = Buffer.concat([Buffer.from(SVG), Buffer.from([0xe1])]);
  pf([sxedio({ sha256: sha(latin), bytes: latin.length })], { 'katopsi_1.svg': latin }, /δεν είναι κείμενο UTF-8/);
  pf([sxedio()], undefined, /όλα τα σχέδια μαζί, συμπιεσμένα/, { orioSynolou: 10 });
  pf([sxedio({ id: KL(SVG) })], undefined, /μορφή κλειδιού φύλλου/);
  pf([sxedio({ id: 'index' })], undefined, /μη έγκυρο id/);
  const f = fakelos([]);
  writeFileSync(join(f, 'sxedia_index.json'), '{');
  assert.throws(() => etoimase(f), /μη έγκυρο JSON/);
  rmSync(join(f, 'sxedia_index.json'));
  assert.throws(() => etoimase(f), /λείπει το sxedia_index\.json/);
});

test('script: diafores βρίσκει αλλαγμένο, χαμένο και περισσευούμενο', () => {
  const [a, b] = [KL(SVG), KL('β')], t = { index: { sha: 'a', json: '1' }, [a]: eggrafi(SVG), [b]: eggrafi('β') };
  assert.deepEqual(diafores(t, structuredClone(t)), []);
  assert.deepEqual(diafores(t, { ...t, [a]: { ...t[a], svg: gzipSync(SVG, { level: 1 }).toString('base64') } }), [], 'άλλα bytes, ίδιο SVG');
  assert.deepEqual(diafores(t, { index: t.index, [a]: { ...t[a], svg: t[b].svg }, [b]: t[b], z: {} }), [a, 'επιπλέον στη βάση: z']);
  assert.deepEqual(diafores(t, null), ['index', a, b]);
  for (const x of [null, { ...t[a], allo: 1 }, { sha: t[a].sha, svg: SVG }, { sha: t[b].sha, svg: t[a].svg }]) assert.equal(akeraioFyllo(x, t[a].sha), false);
});

// Σχέδιο που δίνεται και σε συνεργείο
const MONTELA = [{ ktirio: 'Α', arxeio: 'a.ifc', sha256: 'a'.repeat(64) }];
const giaSynergeio = (alla = {}, k = {}) => sxedio({ id: 'd-1', eidos: 'leptomereia', kodikos: 'Λ-1', onoma: 'Κοινή λεπτομέρεια', anatheorisi: 'P01', ...alla,
  kataskevi: { synergeia: ['ktistes'], katigoria: 'toixoi', ktiria: ['Α'], orofoi: [], thesi: 'δοκιμή', montela: MONTELA, apotypoma: sha(SVG), egkrisi: null, ...k } });
const egkekrimeno = () => giaSynergeio({ anatheorisi: 'C01' }, { egkrisi: { onoma: 'Δοκιμή', imerominia: '2026-02-01', montela: MONTELA, apotypoma: sha(SVG), kodikos: 'Λ-1', anatheorisi: 'C01', ktiria: ['Α'], orofoi: [], thesi: 'δοκιμή', klimaka: sxedio().klimaka ?? null } });
// ό,τι γίνεται μετά από μια έγκριση: πρέπει να φτάνει στη σελίδα, αλλιώς το παλιό φύλλο μένει «ΕΓΚΡΙΘΗΚΕ»
const NEO_SVG = SVG.replace('</svg>', '<path d="M0 0h1"/></svg>'), neoFyllo = { arxeio: 'neo.svg', sha256: sha(NEO_SVG), bytes: Buffer.byteLength(NEO_SVG) };
const META = { 'ανάκληση': giaSynergeio({ anatheorisi: 'C01' }), 'C02 προς έγκριση': giaSynergeio({ anatheorisi: 'C02', ...neoFyllo }, { apotypoma: sha(NEO_SVG) }), 'P04 πρόχειρο': giaSynergeio({ anatheorisi: 'P04', ...neoFyllo }, { apotypoma: sha(NEO_SVG) }) };

test('script: τι θα έχαναν τα συνεργεία από το νέο ευρετήριο', () => {
  const x = (palia, nea) => { const a = xamenaKataskevis(palia, nea); assert.deepEqual(a.xorisEgkrisi, []); return a.xamena; };
  assert.deepEqual(x([sxedio(), egkekrimeno()], [egkekrimeno()]), [], 'σχέδιο μόνο της άδειας: δεν το κρίνει αυτός ο έλεγχος');
  assert.deepEqual(x([giaSynergeio()], [egkekrimeno()]), []);
  assert.match(x([giaSynergeio()], [sxedio()])[0], /^Λ-1 «Κοινή λεπτομέρεια»: λείπει από το νέο ευρετήριο$/);
  assert.match(x([giaSynergeio()], [{ ...giaSynergeio(), kataskevi: null }])[0], /δεν είναι πια σχέδιο για συνεργείο/);
  assert.match(x([giaSynergeio()], [giaSynergeio({ arxeio: null })])[0], /έμεινε χωρίς φύλλο/);
  assert.match(x([egkekrimeno()], [sxedio()])[0], /λείπει από το νέο ευρετήριο/, 'εγκεκριμένο που λείπει');
  assert.match(x([egkekrimeno()], [{ ...egkekrimeno(), arxeio: null }])[0], /έμεινε χωρίς φύλλο/);
  // το φύλλο υπάρχει και χάνεται μόνο η έγκριση: δεν σταματά, το λέει
  for (const [ti, neo] of Object.entries(META)) {
    const { xamena, xorisEgkrisi } = xamenaKataskevis([egkekrimeno()], [neo]);
    assert.deepEqual([xamena, xorisEgkrisi.length], [[], 1], ti);
    assert.match(xorisEgkrisi[0], new RegExp(`^Λ-1 «Κοινή λεπτομέρεια»: C01 εγκεκριμένο → ${neo.anatheorisi} «ΠΡΟ.*, όχι για κατασκευή»$`), ti);
  }
});

test('script ως διεργασία: --elegxos χωρίς σύνδεση· ανέβασμα = έλεγχος του ζωντανού, φύλλα, ευρετήριο, διαγραφές, το καθένα με ανάγνωση πίσω', () => {
  const R = mkdtempSync(join(tmpdir(), 'sxedia-cli-'));
  fakeloi.push(R);
  const p = (...a) => join(R, ...a);
  for (const f of ['scripts', 'public', 'bin']) mkdirSync(p(f));
  for (const a of readdirSync(join(REPO, 'scripts')).filter(x => x.endsWith('.mjs'))) copyFileSync(join(REPO, 'scripts', a), p('scripts', a));
  for (const a of ['arxeia.js', 'fyllo_vasis.js', 'sxedia-koina.js', 'leptomereies-koina.js']) copyFileSync(join(REPO, 'public', a), p('public', a));
  for (const a of ['kodikos_akinitou.js', 'syndesmos_stoixeiou.js']) cpSync(join(REPO, 'public/v3', a), p('public/v3', a), { recursive: true });
  writeFileSync(p('config.json'), JSON.stringify({ erga: { dokimi: { fakelos: R, sxedia: fakelos([sxedio(), leipei()]) }, xoris: { fakelos: R } } }));
  writeFileSync(p('bin/pseytiko.mjs'), `import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
const [entoli, diadromi, arxeio] = process.argv.slice(2), D = process.env.PSEYTIKO + '/';
appendFileSync(D + 'kliseis.txt', entoli + ' ' + diadromi + (process.argv.includes('--shallow') ? ' --shallow' : '') + '\\n');
const vasi = existsSync(D + 'vasi.json') ? JSON.parse(readFileSync(D + 'vasi.json', 'utf8')) : null, paidi = diadromi.split('/')[3];
if (entoli === 'database:update' && !existsSync(D + 'allagmeni')) {
  if (existsSync(D + 'kopse')) { const n = +readFileSync(D + 'kopse', 'utf8'); if (!n) process.exit(1); writeFileSync(D + 'kopse', String(n - 1)); }
  const neo = { ...vasi, ...JSON.parse(readFileSync(arxeio, 'utf8')), ...(existsSync(D + 'xenos') ? { index: { sha: 'ξένο', json: '{}' } } : {}) };
  writeFileSync(D + 'vasi.json', JSON.stringify(Object.fromEntries(Object.entries(neo).filter(([, v]) => v !== null))));
}
if (entoli === 'database:get') writeFileSync(process.argv[process.argv.indexOf('--output') + 1], JSON.stringify(paidi ? vasi?.[paidi] ?? null : vasi));
`);
  writeFileSync(p('bin/firebase.cmd'), `@"${process.execPath}" "%~dp0pseytiko.mjs" %*\r\n`);
  writeFileSync(p('bin/firebase'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/pseytiko.mjs" "$@"\n`);
  chmodSync(p('bin/firebase'), 0o755);
  const PATH = Object.keys(process.env).find(k => k.toUpperCase() === 'PATH') ?? 'PATH';
  const trexe = (...o) => spawnSync(process.execPath, [p('scripts/sxedia.mjs'), ...o],
    { cwd: R, encoding: 'utf8', timeout: 60_000, env: { ...process.env, PAGONIS_CONFIG: undefined, [PATH]: p('bin') + delimiter + process.env[PATH], PSEYTIKO: R } });

  let r = trexe('dokimi', '--elegxos');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /✓ Έλεγχος εντάξει \(1 από 2 έτοιμα\).*Δεν ανέβηκε τίποτα/);
  assert.equal(existsSync(p('kliseis.txt')), false);
  r = trexe('dokimi');
  assert.equal(r.status, 0, r.stderr);
  const kliseis = () => { const k = readFileSync(p('kliseis.txt'), 'utf8').trim().split('\n'); rmSync(p('kliseis.txt')); return k; };
  const DIAVASMA = 'database:get /sxedia/dokimi/index', KLEIDIA = 'database:get /sxedia/dokimi --shallow', FYLLO = id => `database:get /sxedia/dokimi/${id}`;
  const GRAPSE = 'database:update /sxedia/dokimi', vasi = () => JSON.parse(readFileSync(p('vasi.json'), 'utf8'));
  // φύλλα και ανάγνωση πίσω, ξανά ευρετήριο και κλειδιά πριν γραφτεί το ευρετήριο, στο τέλος οι διαγραφές
  const anevasma = (fylla, { svinei = false } = {}) => [DIAVASMA, KLEIDIA, ...(fylla.length ? [GRAPSE, ...fylla.map(x => FYLLO(KL(x))), DIAVASMA, KLEIDIA] : []), GRAPSE, DIAVASMA, ...(svinei ? [GRAPSE, KLEIDIA] : [])];
  assert.deepEqual(kliseis(), anevasma([SVG]));
  assert.deepEqual(vasi()[KL(SVG)], eggrafi(SVG));

  // το επόμενο πακέτο δεν ξέρει τις λεπτομέρειες: δεν γράφει, ώσπου να ζητηθεί ρητά
  const paketo = (...sxedia) => writeFileSync(p('config.json'), JSON.stringify({ erga: { dokimi: { fakelos: R, sxedia: fakelos(sxedia, { 'katopsi_1.svg': SVG, 'neo.svg': NEO_SVG }) }, xoris: { fakelos: R } } }));
  paketo(sxedio(), egkekrimeno());
  assert.equal(trexe('dokimi').status, 0);
  kliseis();
  paketo(sxedio(), leipei());
  for (const o of [[], ['--elegxos-vasis']]) {
    r = trexe('dokimi', ...o);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Δεν ανέβηκε τίποτα\..*θα χάνονταν 1: Λ-1 «Κοινή λεπτομέρεια».*--afairesi-leptomereion/);
    assert.deepEqual(kliseis(), [DIAVASMA], 'καμία εγγραφή');
  }
  // ανάκληση, C02 και P04 περνούν με προειδοποίηση, και στον έλεγχο του αυτόματου ανεβάσματος και στο ανέβασμα
  for (const [ti, neo] of Object.entries(META)) {
    paketo(sxedio(), egkekrimeno());
    assert.equal(trexe('dokimi').status, 0);
    kliseis();
    paketo(sxedio(), neo);
    for (const [o, kl] of [[['--elegxos-vasis'], [DIAVASMA]], [[], anevasma(neo.sha256 === egkekrimeno().sha256 ? [] : [NEO_SVG])]]) {
      r = trexe('dokimi', ...o);
      assert.equal(r.status, 0, `${ti}: ${r.stderr}`);
      assert.match(r.stdout, /⚠ δεν είναι πια εγκεκριμένα για κατασκευή 1: Λ-1 «Κοινή λεπτομέρεια»/, ti);
      assert.deepEqual(kliseis(), kl, ti);
    }
    const zontano = JSON.parse(JSON.parse(readFileSync(p('vasi.json'), 'utf8')).index.json).sxedia.find(s => s.id === 'd-1');
    assert.deepEqual([zontano.anatheorisi, zontano.kataskevi.egkrisi], [neo.anatheorisi, null], ti);
  }
  paketo(sxedio(), leipei());
  r = trexe('dokimi', '--afairesi-leptomereion');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(kliseis(), anevasma([], { svinei: true }), 'το ευρετήριο και μετά η διαγραφή, κανένα φύλλο');
  assert.deepEqual(Object.keys(vasi()).sort(), [KL(SVG), 'index']);
  r = trexe('dokimi', '--elegxos-vasis');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Δεν ανέβηκε τίποτα/);
  assert.deepEqual(kliseis(), [DIAVASMA]);

  // τίποτα δεν άλλαξε: καμία εγγραφή, και η επαλήθευση μόνο διαβάζει
  for (const [o, m] of [[[], /✓ Δεν χρειάστηκε ανέβασμα/], [['--epalithefsi'], /✓ Επαληθεύτηκαν/]]) {
    r = trexe('dokimi', ...o);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, m);
    assert.deepEqual(kliseis(), [DIAVASMA, KLEIDIA]);
  }
  // χωρίς μνήμη το φύλλο δεν θεωρείται σωστό επειδή το λέει το ευρετήριο: διαβάζεται, και το χαλασμένο ξαναγράφεται μόνο με ανέβασμα
  const sosti = vasi(), grapseVasi = v => writeFileSync(p('vasi.json'), JSON.stringify(v));
  grapseVasi({ ...sosti, [KL(SVG)]: { ...sosti[KL(SVG)], svg: 'χαλασμένο' } });
  rmSync(p('.katastasi'), { recursive: true });
  r = trexe('dokimi', '--epalithefsi');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Η βάση δεν είναι ίδια με τα τοπικά αρχεία: katopsi-1/);
  assert.deepEqual(kliseis(), [DIAVASMA, KLEIDIA, FYLLO(KL(SVG))]);
  assert.equal(trexe('dokimi').status, 0);
  assert.deepEqual(vasi(), sosti);

  // η παλιά μορφή μένει ολόκληρη ώσπου να ισχύσει το νέο ευρετήριο. Κόβεται μετά από 1, 2, 3 εγγραφές: η σελίδα έχει πάντα ολόκληρο σύνολο
  const PALIO = SVG.replace('9 9', '7 7'), palioJson = JSON.stringify({ v: 1, sxedia: [sxedio({}, PALIO)] });
  const palia = { index: { sha: sha(palioJson), json: palioJson }, 'katopsi-1': { sha: sha(PALIO), svg: PALIO } };
  const allo = sxedio({ id: 'katopsi-2', kodikos: 'Α-2', arxeio: 'neo.svg' }, NEO_SVG), script = readFileSync(p('scripts/sxedia.mjs'), 'utf8');
  assert.match(script, /export const ORIO_PARTIDAS = [\d_]+;/);
  writeFileSync(p('scripts/sxedia.mjs'), script.replace(/export const ORIO_PARTIDAS = [\d_]+;/, 'export const ORIO_PARTIDAS = 1;'));   // ένα φύλλο ανά παρτίδα
  paketo(sxedio(), allo);
  grapseVasi(palia);
  rmSync(p('.katastasi'), { recursive: true });
  kliseis();
  const [K1, K2] = [KL(SVG), KL(NEO_SVG)].sort(), dyo = { [KL(SVG)]: eggrafi(SVG), [KL(NEO_SVG)]: eggrafi(NEO_SVG) };
  const vimata = [[1, { ...palia, [K1]: dyo[K1] }], [1, { ...palia, ...dyo }], [1, { ...dyo, index: null, 'katopsi-1': palia['katopsi-1'] }]];
  for (const [i, [n, anamenomeno]] of vimata.entries()) {
    writeFileSync(p('kopse'), String(n));
    r = trexe('dokimi');
    assert.equal(r.status, 1, `διακοπή ${i + 1}`);
    assert.equal(kliseis().filter(x => x === GRAPSE).length, n + 1, `διακοπή ${i + 1}: ό,τι γράφτηκε δεν ξαναγράφεται`);
    const v = vasi();
    if (i === 2) { assert.equal(JSON.parse(v.index.json).sxedia.length, 2); v.index = null; }
    assert.deepEqual(v, anamenomeno, `διακοπή ${i + 1}`);
  }
  rmSync(p('kopse'));
  assert.equal(trexe('dokimi').status, 0);
  assert.deepEqual(kliseis(), [DIAVASMA, KLEIDIA, GRAPSE, KLEIDIA], 'μένει μόνο η διαγραφή της παλιάς μορφής');
  assert.deepEqual(Object.keys(vasi()).sort(), [K1, K2, 'index'].sort());

  // άλλο ανέβασμα έγραψε ευρετήριο όσο ανέβαιναν τα φύλλα: δεν το πατάμε
  grapseVasi(palia);
  writeFileSync(p('xenos'), '');
  r = trexe('dokimi');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Το ευρετήριο της βάσης άλλαξε όσο ανέβαιναν τα φύλλα/);
  assert.equal(vasi().index.sha, 'ξένο');
  rmSync(p('xenos'));

  writeFileSync(p('vasi.json'), JSON.stringify({ index: { sha: 'x', json: '{' } }));
  assert.match(trexe('dokimi').stderr, /το ζωντανό ευρετήριο δεν διαβάζεται/);

  rmSync(p('vasi.json'));
  writeFileSync(p('allagmeni'), '');
  r = trexe('dokimi');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Η βάση ΔΙΑΦΕΡΕΙ/);
  assert.match(trexe('xoris').stderr, /δεν έχει "sxedia"/);
  assert.match(trexe('dokimi', '--allo').stderr, /Άγνωστη επιλογή/);
});

test('σχέδιο ανεβάσματος: γράφονται μόνο όσα λείπουν, και ό,τι δεν έχει επαληθευτεί διαβάζεται', () => {
  const index = { sha: sha('{}'), json: '{}' }, topika = { index, gz_a: { sha: '1', svg: 'α' }, gz_b: { sha: '2', svg: 'β' }, gz_c: { sha: '3', svg: 'γ' } };
  const x = (zontano, kleidia, mnimi) => sxedioAnevasmatos(topika, zontano, kleidia, mnimi), OLA = Object.keys(topika), M = { gz_a: '1', gz_b: '2', gz_c: '3' };
  assert.deepEqual(x(index, OLA, M), { index: false, grafontai: [], agnosta: [], svinontai: [] });
  assert.deepEqual(x({ sha: 'x', json: 'x' }, ['index', 'gz_a', 'gz_b', 'd'], M), { index: true, grafontai: ['gz_c'], agnosta: [], svinontai: ['d'] });
  assert.deepEqual(x(index, OLA, { gz_a: '1', gz_b: 'άλλο' }).agnosta, ['gz_b', 'gz_c'], 'ό,τι δεν θυμάται');
  assert.deepEqual(x(null, [], M), { index: true, grafontai: ['gz_a', 'gz_b', 'gz_c'], agnosta: [], svinontai: [] }, 'η μνήμη δεν αρκεί χωρίς κλειδί στη βάση');
  assert.equal(x({ ...index, allo: 1 }, OLA, M).index, true, 'ξένο πεδίο στο ευρετήριο');
});

test('παρτίδες: με τη σειρά των κλειδιών, ως το όριο, και μεγάλο φύλλο μόνο του', () => {
  const d = Object.fromEntries(Object.entries({ c: 3, a: 4, b: 5, e: 20, d: 1, f: 2 }).map(([k, n]) => [k, { svg: 'x'.repeat(n) }]));
  assert.deepEqual(partides(Object.keys(d), d, 9), [['a', 'b'], ['c', 'd'], ['e'], ['f']]);
  assert.deepEqual(partides([], d, 9), []);
});

test('μνήμη επαλήθευσης: κρατά όσα υπάρχουν, λήγει για όλα μαζί, και χαλασμένη δεν μετρά', () => {
  const R = mkdtempSync(join(tmpdir(), 'sxedia-mnimi-')), f = join(R, 'k', 'x.json'), D = { index: {}, a: { sha: '1' }, b: { sha: '2' } };
  fakeloi.push(R);
  mnimiEpalithefsis(f, () => 1000).vale(['a', 'b'], D);
  assert.deepEqual(mnimiEpalithefsis(f, () => 2000).fylla, { a: '1', b: '2' });
  mnimiEpalithefsis(f, () => 3000).vale(['a'], { index: {}, a: { sha: '9' } });
  assert.deepEqual(mnimiEpalithefsis(f, () => 999 + ORIO_MNIMIS_MS).fylla, { a: '9' });
  assert.deepEqual(mnimiEpalithefsis(f, () => 1000 + ORIO_MNIMIS_MS).fylla, {}, 'η ανανέωση δεν παρατείνει τη λήξη');
  assert.deepEqual(mnimiEpalithefsis(f, () => 0).fylla, {}, 'ρολόι που γύρισε πίσω');
  writeFileSync(f, '{');
  assert.deepEqual(mnimiEpalithefsis(f).fylla, {});
});

// ---------- κανόνες βάσης ----------
test('κανόνες: ίδια ανάγνωση με montela, καμία εγγραφή από client, κλειστό σχήμα, ίδια όρια και ίδιο id με τον κώδικα', () => {
  const R = JSON.parse(ana('database.rules.json')).rules, S = R.sxedia.$ergo;
  assert.equal(S['.read'], R.montela.$ergo['.read']);
  assert.equal(S['.write'], false);
  assert.equal(R.sxedia['.read'], undefined);
  for (const k of ['index', '$sxedio']) assert.equal(S[k].$allo['.validate'], false);
  assert.ok(S.index.json['.validate'].includes(`length <= ${ORIO_INDEX}`));
  assert.ok(S.$sxedio.svg['.validate'].includes(`length < ${ORIO_SVG}`));
  assert.ok(S.$sxedio['.validate'].includes(`matches(/${SXEDIO_ID.source}/)`));
  assert.equal(egkyroId('index'), false, 'το κλειδί του ευρετηρίου δεν είναι σχέδιο');
});

// ---------- προβολέας ----------
const konta = (a, b, ti) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${ti}: ${a} ≠ ${b}`));
const F = { w: 420, h: 297 };
test('προβολέας: προσαρμογή όλου του φύλλου, στο κέντρο', () => {
  for (const [W, H] of [[800, 600], [300, 900]]) {
    const vb = prosarmogi(F, W, H);
    assert.ok(vb[2] >= F.w && vb[3] >= F.h, 'χωρά');
    konta([vb[0] + vb[2] / 2, vb[1] + vb[3] / 2], [210, 148.5], 'κέντρο');
    konta([vb[2] / vb[3]], [W / H], 'αναλογία');
  }
});
test('προβολέας: μετακίνηση, δύο δάχτυλα (το σημείο κάτω από το μέσο μένει), νέο μέγεθος', () => {
  konta(metakinise([0, 0, 400, 300], 80, -40, 800), [-40, 20, 400, 300], 'μετακίνηση');
  const vb = [0, 0, 400, 300], neo = dyoDaktyla(vb, [[300, 300], [500, 300]], [[250, 350], [650, 350]], 800, oriaFyllou(F));
  konta([neo[2], neo[3]], [200, 150], 'διπλάσια απόσταση = διπλάσιο ζουμ');
  konta([neo[0] + 450 * neo[2] / 800, neo[1] + 350 * neo[2] / 800], [200, 150], 'σημείο');
  konta(dyoDaktyla(vb, [[1, 1], [1, 1]], [[1, 1], [1, 1]], 800, oriaFyllou(F)), vb, 'ίδιο σημείο: τίποτα');
  konta(neoMegethos([0, 0, 400, 300], 800, 400), [0, 50, 400, 200], 'νέο μέγεθος');
});

test('εκτύπωση: χαρτί ίδιο με το φύλλο, ή προσανατολισμός όταν δεν δηλώνει χιλιοστά', () => {
  assert.match(cssEktyposis(diastaseisSvg(SVG)), /^@page\{size:420mm 297mm;margin:0\}/);
  assert.equal(cssEktyposis({ w: 1, h: 2, mm: null }), '@page{size:portrait;margin:0}');
  assert.equal(cssEktyposis({ w: 2, h: 1, mm: null }), '@page{size:landscape;margin:0}');
});

// ---------- λίστα, με ελάχιστο ψεύτικο DOM ----------
function pseytikoEggrafo() {
  const doc = { createElement(tag) {
    const e = { tagName: tag, ownerDocument: doc, children: [], attrs: {}, akroates: {}, className: '', textContent: '',
      setAttribute(k, v) { e.attrs[k] = v; }, removeAttribute(k) { delete e.attrs[k]; }, append(...c) { e.children.push(...c); },
      replaceChildren(...c) { e.children = c; }, addEventListener(t, f) { e.akroates[t] = f; } };
    return e;
  } };
  return doc;
}
const ola = e => [e, ...e.children.flatMap(ola)];
test('λίστα: σύνδεσμος μόνο όπου υπάρχει αρχείο, κάθε κατάσταση με λέξη, κενό είδος φαίνεται', () => {
  const riza = pseytikoEggrafo().createElement('nav'), epilegmena = [];
  const L = lista(riza, [sxedio(), leipei()], { href: id => `?sxedio=${id}`, otanEpilogi: id => epilegmena.push(id) });
  const syndesmoi = ola(riza).filter(e => e.tagName === 'a');
  assert.deepEqual(syndesmoi.map(a => a.href), ['?sxedio=katopsi-1']);
  const keimena = ola(riza).map(e => e.textContent).filter(Boolean);
  for (const k of ['1 από 2 έτοιμα', '1 λείπουν', 'Έτοιμο', 'Λείπει', '31/01/2026', 'άρθρο δοκιμής']) assert.ok(keimena.includes(k), k);
  assert.equal(keimena.filter(k => k === 'Δεν έχει δηλωθεί σχέδιο.').length, 6);
  const klik = alla => { let p = false; syndesmoi[0].akroates.click({ button: 0, preventDefault() { p = true; }, ...alla }); return p; };
  assert.equal(klik({ ctrlKey: true }), false, 'νέα καρτέλα: ο σύνδεσμος');
  assert.equal(klik({}), true);
  assert.deepEqual(epilegmena, ['katopsi-1']);
  L.trexon('katopsi-1'); assert.equal(syndesmoi[0].attrs['aria-current'], 'true');
  L.trexon(null); assert.equal(syndesmoi[0].attrs['aria-current'], undefined);
  assert.equal(imerominiaKeimeno(null), '');
  assert.deepEqual(stoixeia(leipei({ klimaka: null, nomos: null })), []);
  // κοινό φύλλο: «έτοιμο» για την άδεια δεν σημαίνει ότι δίνεται σε συνεργείο
  const titlos = pseytikoEggrafo().createElement('div'), simata = () => ola(titlos).filter(e => e.className.startsWith('k-sima')).map(e => e.textContent);
  titlosSxediou(titlos, giaSynergeio(), 'allaxe');
  assert.deepEqual(simata(), ['Έτοιμο', 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή', 'Το μοντέλο άλλαξε']);
  titlosSxediou(titlos, sxedio());
  assert.deepEqual(simata(), ['Έτοιμο']);
  assert.deepEqual(SELIDA_ADEIAS.dika([sxedio(), { id: 'x', eidos: 'kataskevi' }]).map(s => s.id), ['katopsi-1'], 'όσα είναι μόνο για συνεργεία δεν είναι σχέδια της άδειας');
});

// ---------- σελίδα ----------
test('σελίδα: το SVG μόνο ως <img> από blob, ποτέ ως markup· κανένα inline script', () => {
  const html = ana('public/sxedia.html');
  assert.match(html, /<img id="fyllo"/);
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)|\son[a-z]+=|<iframe|<object|<embed/i);
  for (const a of ['sxedia.js', 'sxedia-fortotis.js', 'sxedia-provoleas.js', 'sxedia-koina.js']) {
    const k = ana(`public/${a}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/ \/\/ .*$/gm, '');
    assert.doesNotMatch(k, /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|document\.write|createContextualFragment/, a);
  }
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
  for (const [, id] of ana('public/sxedia-fortotis.js').matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.has(id), `λείπει το #${id}`);
  assert.deepEqual(Object.keys(KATASTASEIS), ['etoimo', 'proxeiro', 'leipei']);
});

test('ADR-0017: οι εντολές της σελίδας έχουν το σχήμα του μητρώου, εικονίδια του sprite και ίδιο εικονίδιο με την ίδια έννοια', () => {
  const eik = id => MITROO.find(x => x.id === id).eikonidio, sx = id => ENTOLES_SXEDION.find(x => x.id === id).eikonidio;
  for (const x of ENTOLES_SXEDION) {
    assert.deepEqual(Object.keys(x), Object.keys(MITROO[0]), x.id);
    assert.ok(EIKONIDIA[x.eikonidio], x.eikonidio);
  }
  assert.deepEqual([sx('sx-prosarmogi'), sx('sx-ektyposi'), sx('sx-lipsi'), sx('sx-lista')], [eik('zoom-olo'), eik('exagogi'), eik('apothikefsi'), eik('exodos-mesa')]);
});
