// Λεπτομέρειες κατασκευής: το πεδίο kataskevi του ευρετηρίου, η έγκριση, ο έλεγχος μοντέλου, η σήμανση πάνω στο φύλλο, τα φίλτρα
// και η λίστα. Συνθετικά δεδομένα (ADR-0007). Η πραγματική σελίδα σε Chromium: selida_leptomereies.test.mjs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { kleidiFyllou } from '../../public/fyllo_vasis.js';
import { FILTRA, filtraApo, filtrarismena, listaLeptomereion, meFiltra, onomaOrofou, onomaPdf, SELIDA_LEPTOMEREION, stoixeiaLeptomereias, timesFiltron, titlosLeptomereias } from '../../public/leptomereies.js';
import { EIDOS_KATASKEVIS, KATASTASEIS_KATASKEVIS, KATIGORIES, METAVLITA, SYNERGEIA, aitiaArnisisKataskevis, elegxosKataskevis, katastasiKataskevis, neaMontela, sxedioGiaApotypoma } from '../../public/leptomereies-koina.js';
import { synolaMazi } from '../../public/leptomereies-mazi.js';
import { kataKodiko, kleistesOmades, omades, omadesAna, OMADES_ANA, plithos, ypoomades } from '../../public/leptomereies-omades.js';
import { DPI_MEGISTO, megethosEikonas, ORIO_PIXEL } from '../../public/leptomereies-pdf.js';
import { KATASTASEIS_FYLLOU, KATASTASEIS_MONTELOU, elegxosMontelou, katastasiFyllou, keimenaSimansis, meSimansi } from '../../public/leptomereies-simansi.js';
import { ENTOLES_SXEDION, simataKataskevis } from '../../public/sxedia.js';
import { aitiaArnisisSvg, diastaseisSvg, elegxosIndex, tisAdeias, tisKataskevis } from '../../public/sxedia-koina.js';
import { pdfMeEikona } from '../../public/v3/exagogi_opsis.js';
import { ORIO_STOIXEION, ftiaxeSyndesmoStoixeiou } from '../../public/v3/syndesmos_stoixeiou.js';
import { etoimase } from '../sxedia.mjs';
import { gid } from './statika_fantastika.mjs';

const ana = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const sha = b => createHash('sha256').update(b).digest('hex');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><text>Λεπτομέρεια δοκιμής</text></svg>';
const IFC = { a: 'a'.repeat(64), b: 'b'.repeat(64), palio: '0'.repeat(64) };
const kataskevi = (alla = {}) => ({ synergeia: ['ktistes'], katigoria: 'toixoi', ktiria: ['Α'], orofoi: ['1', '2'], thesi: 'εξωτερικός τοίχος, άξονας 3',
  montela: [{ ktirio: 'Α', arxeio: 'dokimi-a.ifc', sha256: IFC.a }], apotypoma: sha(SVG), egkrisi: null, kokkina: null, sto3d: [], katoikia: null, meli: [], mazi: [], ...alla });
const lept = (id, k = {}, alla = {}) => ({ id, eidos: EIDOS_KATASKEVIS, kodikos: `DOK-${id}`, onoma: `Δοκιμή ${id}`, klimaka: '1:5', katastasi: 'proxeiro', anatheorisi: 'P01',
  imerominia: '2026-01-31', pigi: 'συνθετικό μοντέλο', nomos: null, arxeio: `${id}.svg`, sha256: sha(SVG), bytes: Buffer.byteLength(SVG), kataskevi: kataskevi(k), ...alla });
const leipei = (id, k = {}) => lept(id, { montela: [], thesi: null, apotypoma: null, ...k }, { katastasi: 'leipei', anatheorisi: null, imerominia: null, pigi: null, arxeio: null, sha256: null, bytes: null });
const egkrisi = (id = 'a1') => ({ onoma: 'Δοκιμή Μηχανικός', imerominia: '2026-02-01', montela: kataskevi().montela, apotypoma: sha(SVG), kodikos: `DOK-${id}`, anatheorisi: 'C01', ktiria: ['Α'],
  orofoi: ['1', '2'], thesi: 'εξωτερικός τοίχος, άξονας 3', klimaka: '1:5' });
const egkekrimeno = (id = 'e1') => lept(id, { egkrisi: egkrisi(id) }, { anatheorisi: 'C01', katastasi: 'etoimo' });
const index = (...sxedia) => elegxosIndex({ v: 1, sxedia });

// ---------- σχήμα και έγκριση ----------
test('ευρετήριο: δεκτά πρόχειρο, εγκεκριμένο, «λείπει» και κοινό με την άδεια· κάθε σελίδα βλέπει τα δικά της', () => {
  const koino = lept('d1', {}, { eidos: 'leptomereia' }), adeias = lept('k1', {}, { eidos: 'katopsi', kataskevi: null });
  const { sxedia, lathi } = index(lept('a1'), egkekrimeno(), leipei('l1'), koino, adeias);
  assert.deepEqual(lathi, []);
  assert.deepEqual(sxedia[0], lept('a1'));
  assert.deepEqual(tisKataskevis(sxedia).map(s => s.id), ['a1', 'e1', 'l1', 'd1']);
  assert.deepEqual(tisAdeias(sxedia).map(s => s.id), ['d1', 'k1']);
  assert.deepEqual(SELIDA_LEPTOMEREION.dika(sxedia).map(s => s.id), ['a1', 'e1', 'l1', 'd1']);
  assert.deepEqual(sxedia.slice(0, 3).map(katastasiKataskevis), ['proxeiro', 'egkrithike', 'leipei']);
});

test('ευρετήριο: κάθε λάθος του kataskevi ονομάζεται', () => {
  const lathos = (k, alla) => index(lept('a1', k, alla)).lathi.join('\n');
  for (const [k, re] of [
    [{ synergeia: [] }, /synergeia/], [{ synergeia: ['allo'] }, /synergeia/], [{ synergeia: ['ktistes', 'ktistes'] }, /synergeia/], [{ synergeia: ['constructor'] }, /synergeia/],
    [{ katigoria: 'allo' }, /katigoria/], [{ ktiria: [] }, /ktiria/], [{ orofoi: ['δώμα'] }, /orofoi/], [{ orofoi: [1] }, /orofoi/], [{ thesi: null }, /thesi/],
    [{ montela: [] }, /montela: θέλει το IFC/], [{ montela: [{ ktirio: 'Α', arxeio: 'a.ifc', sha256: 'x' }] }, /montela/],
    [{ montela: [kataskevi().montela[0], kataskevi().montela[0]] }, /μία ανά κτίριο/], [{ montela: [{ ...kataskevi().montela[0], ekdosi: 'v2, πάχος 250' }] }, /ekdosi \(μία λέξη\)/], [{ ktiria: ['Α', 'Β', 'Γ'] }, /λείπει το IFC για Β, Γ/],
  ]) assert.match(lathos(k), re, JSON.stringify(k));
  assert.match(lathos({}, { kataskevi: null }), /θέλει το πεδίο kataskevi/);
  assert.match(lathos({}, { kataskevi: [] }), /δεν είναι αντικείμενο/);
  assert.match(index(leipei('l', { montela: kataskevi().montela })).lathi.join(), /που λείπει δεν έχει μοντέλο/);
});

test('έγκριση: ποτέ χωρίς ρητό πεδίο, ποτέ σε άλλο φύλλο, και μόνο με αναθεώρηση C..· το C01 φαίνεται πρώτα «προς έγκριση»', () => {
  const lathos = (k, alla) => index(lept('a1', k, alla)).lathi.join('\n');
  // το ίδιο ακριβώς φύλλο πριν και μετά την έγκριση: αλλάζει μόνο το ευρετήριο
  const pros = lept('a1', {}, { anatheorisi: 'C01' }), meta = egkekrimeno('a1');
  assert.deepEqual(index(pros).lathi, []);
  assert.deepEqual([pros, meta].map(katastasiKataskevis), ['pros_egkrisi', 'egkrithike']);
  assert.equal(pros.sha256, meta.sha256);
  // η έγκριση δένεται με το σχέδιο ΚΑΙ με ό,τι λέει το ευρετήριο ότι είναι: ίδιο σχέδιο με άλλον κωδικό ή κτίριο δεν είναι εγκεκριμένο
  const dyo = [{ ktirio: 'Α', arxeio: 'dokimi-a.ifc', sha256: IFC.a }, { ktirio: 'Β', arxeio: 'dokimi-b.ifc', sha256: IFC.b }];
  for (const [allo, lexi] of [[{ kataskevi: { ...meta.kataskevi, apotypoma: IFC.palio } }, 'άλλο σχέδιο'], [{ kataskevi: { ...meta.kataskevi, apotypoma: undefined } }, 'άλλο σχέδιο'], [{ kodikos: 'DOK-a2' }, 'άλλον κωδικό'], [{ anatheorisi: 'C02' }, 'άλλη αναθεώρηση'],
    [{ kataskevi: { ...meta.kataskevi, ktiria: ['Α', 'Β'], montela: dyo } }, 'άλλο κτίριο'], [{ kataskevi: { ...meta.kataskevi, ktiria: ['Β'], montela: dyo } }, 'άλλο κτίριο'],
    [{ kataskevi: { ...meta.kataskevi, orofoi: ['1', '2', '3'] } }, 'άλλον όροφο'], [{ kataskevi: { ...meta.kataskevi, orofoi: [] } }, 'άλλον όροφο'],
    [{ kataskevi: { ...meta.kataskevi, thesi: 'εσωτερικός τοίχος' } }, 'άλλη θέση'], [{ klimaka: '1:10' }, 'άλλη κλίμακα'], [{ klimaka: null }, 'άλλη κλίμακα']]) {
    assert.equal(katastasiKataskevis({ ...meta, ...allo }), 'pros_egkrisi', lexi);
    const { lathi, sxima, sxedia } = index({ ...meta, ...allo }, egkekrimeno('e2'));
    assert.ok(lathi.length === 1 && lathi[0].includes(`η έγκριση δόθηκε για ${lexi}`), `${lexi}: ${lathi}`);
    // το ανέβασμα σταματά, αλλά στη σελίδα πέφτει μόνο αυτό το φύλλο: το ευρετήριο διαβάζεται
    assert.deepEqual([sxima, sxedia[0].kataskevi.egkrisi, ...sxedia.map(katastasiKataskevis)], [[], null, 'pros_egkrisi', 'egkrithike'], lexi);
  }
  const diplo = seira => ({ ...meta, kataskevi: { ...meta.kataskevi, ktiria: ['Α', 'Β'], montela: dyo, egkrisi: { ...egkrisi(), ktiria: seira, montela: dyo } } });
  assert.deepEqual([['Β', 'Α'], ['Α', 'Α'], 'Α', undefined].map(x => katastasiKataskevis(diplo(x))), ['egkrithike', 'pros_egkrisi', 'pros_egkrisi', 'pros_egkrisi'], 'η σειρά των κτιρίων δεν μετρά');
  // πεδίο που δεν γράφει η έγκριση δεν το συμπληρώνουμε εμείς: δεν ισχύει, και το ανέβασμα λέει ποιο λείπει
  for (const pedio of ['montela', 'apotypoma', 'kodikos', 'anatheorisi', 'ktiria', 'orofoi', 'thesi', 'klimaka']) {
    const { [pedio]: _, ...misi } = egkrisi(), s = { ...meta, kataskevi: { ...meta.kataskevi, egkrisi: misi } };
    assert.equal(katastasiKataskevis(s), 'pros_egkrisi', pedio);
    assert.ok(index(s).lathi.length === 1 && index(s).lathi[0].includes(`δεν γράφει ${pedio} (`), `${pedio}: ${index(s).lathi}`);
  }
  assert.match(lathos({}, { anatheorisi: '02' }), /θέλει P01.*ή C01/);
  for (const imerominia of ['2026-99-99', '2026-02-31', '01/02/2026', null]) assert.match(lathos({ egkrisi: { ...egkrisi(), imerominia } }, { anatheorisi: 'C01', katastasi: 'etoimo' }), /egkrisi: θέλει/, imerominia);
  assert.match(lathos({}, { katastasi: 'etoimo' }), /χωρίς έγκριση/);
  assert.match(lathos({ egkrisi: egkrisi() }, {}), /εγκεκριμένο για κατασκευή θέλει C01/);
  assert.match(lathos({ egkrisi: egkrisi() }, { anatheorisi: 'C01' }), /με έγκριση για κατασκευή το σχέδιο είναι «etoimo»/);
  assert.match(lathos({ egkrisi: { apotypoma: sha(SVG) } }, { anatheorisi: 'C01' }), /egkrisi/);
  // «σε αμφιβολία όχι»: κενό αποτύπωμα και στα δύο δεν είναι ίδιο αποτύπωμα· μοντέλο έγκρισης χωρίς sha ή για άλλα κτίρια δεν συγκρίνεται
  for (const [ti, k, e] of [['αποτύπωμα null και στα δύο', { apotypoma: null }, { apotypoma: null }], ['montela null', {}, { montela: null }], ['montela κενό', {}, { montela: [] }], ['montela χωρίς sha', {}, { montela: [{ ktirio: 'Α', arxeio: 'a.ifc' }] }],
    ['montela άλλου κτιρίου', {}, { montela: [dyo[1]] }], ['montela με ένα παραπάνω', {}, { montela: dyo }]]) {
    const s = lept('a1', { ...k, egkrisi: { ...egkrisi(), ...e } }, { anatheorisi: 'C01', katastasi: 'etoimo' });
    assert.deepEqual([katastasiKataskevis(s), index(s).lathi.length, index(s).sxedia[0].kataskevi.egkrisi, neaMontela(s)], ['pros_egkrisi', 1, null, []], `${ti}: ${index(s).lathi}`);
  }
  assert.match(index(leipei('l', { egkrisi: egkrisi('l') })).lathi.join(), /που λείπει δεν εγκρίνεται/);
});

test('έγκριση φύλλου χωρίς κλίμακα ή για όλους τους ορόφους: το γράφει ρητά η ίδια', () => {
  const s = (alla = {}, k = {}, fyllo = {}) => lept('a1', { orofoi: undefined, ...k, egkrisi: { ...egkrisi(), orofoi: [], klimaka: null, ...alla } }, { anatheorisi: 'C01', katastasi: 'etoimo', klimaka: undefined, ...fyllo });
  assert.deepEqual(index(s()).lathi, []);
  for (const [ti, x, katastasi] of [['ρητά χωρίς κλίμακα', s(), 'egkrithike'], ['χωρίς το πεδίο', s({ klimaka: undefined }), 'pros_egkrisi'], ['για άλλη κλίμακα', s({ klimaka: '1:5' }), 'pros_egkrisi'],
    ['χωρίς κλίμακα, και το φύλλο πήρε', s({}, {}, { klimaka: '1:5' }), 'pros_egkrisi'], ['όροφοι χωρίς το πεδίο', s({ orofoi: undefined }), 'pros_egkrisi'], ['άλλη σειρά ορόφων', s({ orofoi: ['2', '1'] }, { orofoi: ['1', '2'] }), 'egkrithike']]) {
    assert.equal(katastasiKataskevis(x), katastasi, ti);
    assert.equal(index(x).lathi.length, katastasi === 'egkrithike' ? 0 : 1, ti);
  }
});

test('μισή ανάκληση: η katastasi λέει «proxeiro» και η έγκριση έμεινε γραμμένη → ποτέ «εγκρίθηκε», τα άλλα φύλλα μένουν', () => {
  const misi = { ...egkekrimeno('a1'), katastasi: 'proxeiro' }, { lathi, sxima, sxedia } = index(misi, egkekrimeno('e2'));
  assert.ok(lathi.length === 1 && /με έγκριση για κατασκευή το σχέδιο είναι «etoimo»/.test(lathi[0]), lathi.join());
  assert.deepEqual([sxima, sxedia[0].kataskevi.egkrisi, ...[misi, ...sxedia].map(katastasiKataskevis)], [[], null, 'pros_egkrisi', 'pros_egkrisi', 'egkrithike']);
  // κοινό με την άδεια: εκεί η katastasi λέει για την άδεια, όχι για το συνεργείο
  const koino = { ...misi, eidos: 'leptomereia' };
  assert.deepEqual([index(koino).lathi, katastasiKataskevis(index(koino).sxedia[0])], [[], 'egkrithike']);
});

test('ευρετήριο: λάθος στο σχήμα το κάνει άχρηστο, λάθος στην έγκριση μόνο το φύλλο μη εγκεκριμένο', () => {
  for (const s of [lept('a1', { ktiria: [] }), lept('a1', {}, { eidos: 'neo' }), lept('a1', {}, { anatheorisi: '02' })]) assert.ok(index(s).sxima.length, JSON.stringify(s));
  for (const s of [lept('a1', { egkrisi: egkrisi() }), lept('a1', { egkrisi: 'ναι' }, { anatheorisi: 'C01', katastasi: 'etoimo' }), lept('a1', { egkrisi: { ...egkrisi(), onoma: ' ' } }, { anatheorisi: 'C01', katastasi: 'etoimo' }),
    leipei('a1', { egkrisi: egkrisi() }), lept('a1', {}, { katastasi: 'etoimo' })]) {
    const { lathi, sxima, sxedia } = index(s);
    assert.ok(lathi.length && !sxima.length && katastasiKataskevis(sxedia[0]) !== 'egkrithike', JSON.stringify([s, lathi, sxima]));
  }
});

// ---------- αποτύπωμα του σχεδίου ----------
const NEO = 'c'.repeat(64);
/** Φύλλο από το IFC `ifc` με τα δύο μεταβλητά πεδία. */
const fyllo = (ifc, imera, ekdosi, alla = x => x) => {
  const montela = [{ ktirio: 'Α', arxeio: 'dokimi-a.ifc', sha256: ifc, ekdosi }];
  const svg = alla(`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297">
<path d="M120 60V210" stroke="black"/><rect x="60" y="60" width="25" height="150" fill="#ddd"/><text x="72" y="55">25</text><text x="300" y="280">Κλίμακα 1:5 · Σχέδιο 7 · C01</text>
<text x="25" y="284" font-size="2.5" data-metavlito="montela">Α ${ekdosi} (${ifc.slice(0, 8)})</text><text data-metavlito="exagogi" x="25" y="280">${imera.split('-').reverse().join('/')}</text></svg>`);
  return { svg, s: lept('a1', { montela }, { sha256: sha(svg), bytes: Buffer.byteLength(svg), imerominia: imera, anatheorisi: 'C01' }) };
};
const apotypoma = ({ svg, s }) => sha(sxedioGiaApotypoma(svg, s));
/** Το φύλλο με την έγκριση που είχε δοθεί στο `egkrimeno`. */
const meEgkrisi = (neo, egkrimeno, k = {}) => ({ ...neo.s, katastasi: 'etoimo', kataskevi: { ...neo.s.kataskevi, apotypoma: apotypoma(neo),
  egkrisi: { ...egkrisi(), montela: egkrimeno.s.kataskevi.montela, apotypoma: apotypoma(egkrimeno) }, ...k } });

test('αποτύπωμα: ίδιο σχέδιο από νέο μοντέλο μένει εγκεκριμένο και το γράφει παντού· η έγκριση κρατά το μοντέλο της', () => {
  const palio = fyllo(IFC.a, '2026-01-31', 'v1'), neo = fyllo(NEO, '2026-03-05', 'v2'), s = meEgkrisi(neo, palio), prin = meEgkrisi(palio, palio);
  assert.notEqual(palio.s.sha256, neo.s.sha256, 'άλλο αρχείο');
  assert.equal(apotypoma(palio), apotypoma(neo), 'ίδιο σχέδιο');
  const { lathi, sxedia: [e] } = index(s);
  assert.deepEqual([lathi, katastasiFyllou(e, 'idio')], [[], 'egkrithike']);
  assert.deepEqual(e.kataskevi.egkrisi.montela, [{ ktirio: 'Α', arxeio: 'dokimi-a.ifc', sha256: IFC.a, ekdosi: 'v1' }]);
  const SIMEIOSI = `Ίδιο σχέδιο, βγήκε από νέο μοντέλο: Α v2 (cccccccc), 05/03/2026`;
  const simata = (x, m, olokliro) => { const d = pseytikoEggrafo(); return simataKataskevis(d, x, m, olokliro).map(k => k.textContent); };
  assert.ok(meSimansi(neo.svg, e, 'idio').includes(SIMEIOSI) && meSimansi(neo.svg, e, 'idio').includes('ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ'));
  assert.deepEqual([simata(e, 'idio', false), simata(e, 'idio', true)], [['ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ', SIMEIOSI], ['ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ', 'Τρέχον μοντέλο', SIMEIOSI]]);
  assert.equal(new Map(stoixeiaLeptomereias(e, true)).get('Έγκριση'), 'Δοκιμή Μηχανικός, 01/02/2026, με μοντέλο Α v1 (aaaaaaaa)');
  // χωρίς νέο μοντέλο, χωρίς έγκριση ή χωρίς τρέχον μοντέλο: καμία σημείωση
  for (const [x, m] of [[prin, 'idio'], [neo.s, 'idio'], [e, 'allaxe'], [e, 'agnosto'], [e, null]]) assert.ok(!simata(x, m, true).some(k => /Ίδιο σχέδιο/.test(k)), m);
  const anaklisi = { ...s, katastasi: 'proxeiro', kataskevi: { ...s.kataskevi, egkrisi: null } };
  assert.deepEqual([index(anaklisi).lathi, katastasiFyllou(index(anaklisi).sxedia[0], 'idio'), neaMontela(anaklisi)], [[], 'pros_egkrisi', []], 'ανάκληση');
});

test('αποτύπωμα: η παραμικρή διαφορά ζητά ξανά έγκριση', () => {
  const palio = fyllo(IFC.a, '2026-01-31', 'v1'), GRAMMI = '<path d="M120 60V210" stroke="black"/>', TAINIA = '<rect x="60" y="60" width="25" height="150" fill="#ddd"/>';
  for (const [ti, apo, se] of [
    ['γραμμή 1 mm πιο πέρα', 'M120 60V210', 'M121 60V210'], ['αριθμός διάστασης', '>25<', '>26<'], ['γέμισμα', '#ddd', '#dde'], ['κείμενο', 'Σχέδιο', 'Σχεδιο'], ['αρίθμηση', 'Σχέδιο 7', 'Σχέδιο 8'],
    ['κλίμακα', '1:5', '1:10'], ['μέγεθος φύλλου', '420mm', '421mm'], ['μία γραμμή λιγότερη', GRAMMI, ''], ['κενό ανάμεσα σε στοιχεία', '/><rect', '/> <rect'],
    ['θέση μεταβλητού πεδίου', 'x="25" y="284"', 'x="25" y="150"'], ['μέγεθος μεταβλητού πεδίου', 'font-size="2.5"', 'font-size="0.1"'],
    // στο SVG το επόμενο σκεπάζει το προηγούμενο: άλλη σειρά μπορεί να κρύβει γραμμή, άρα δεν θεωρείται ίδιο
    ['άλλη σειρά στοιχείων, τίποτε άλλο', GRAMMI + TAINIA, TAINIA + GRAMMI],
  ]) {
    assert.equal(palio.svg.split(apo).length, 2, ti);
    const s = meEgkrisi(fyllo(NEO, '2026-03-05', 'v2', x => x.replace(apo, se)), palio), { lathi, sxima, sxedia } = index(s, egkekrimeno('e2'));
    assert.ok(lathi.length === 1 && /η έγκριση δόθηκε για άλλο σχέδιο/.test(lathi[0]), `${ti}: ${lathi}`);
    assert.deepEqual([sxima, ...sxedia.map(x => katastasiFyllou(x, 'idio'))], [[], 'pros_egkrisi', 'egkrithike'], ti);
  }
});

test('αποτύπωμα: έξω μένουν μόνο έκδοση και sha μοντέλου και ημερομηνία εξαγωγής· κάθε άλλος χαρακτήρας μετρά', () => {
  assert.deepEqual(Object.keys(METAVLITA), ['montela', 'exagogi'], 'νέο μεταβλητό πεδίο = νέα απόφαση (ADR-0032)');
  const { svg, s } = fyllo(IFC.a, '2026-01-31', 'v1'), vasi = sxedioGiaApotypoma(svg, s);
  assert.deepEqual(Object.values(METAVLITA).map(f => f(s)), ['Α v1 (aaaaaaaa)', '31/01/2026']);
  assert.equal(vasi, svg.replace('Α v1 (aaaaaaaa)', '').replace('31/01/2026', ''));
  // κάθε χαρακτήρας του φύλλου, ένας ένας: ή αλλάζει το αποτύπωμα ή το φύλλο απορρίπτεται. Ποτέ «ίδιο»
  for (let i = 0; i < svg.length; i++) {
    const allo = svg.slice(0, i) + (svg[i] === '1' ? '2' : '1') + svg.slice(i + 1);
    let x = null;
    try { x = sxedioGiaApotypoma(allo, s); } catch { /* απορρίπτεται */ }
    assert.notEqual(x, vasi, `θέση ${i}: ${svg.slice(i, i + 20)}`);
  }
  // το πεδίο δεν γίνεται κρυψώνα: ούτε διάσταση, ούτε σχήμα, ούτε άλλο όνομα
  for (const [apo, se, re] of [['31/01/2026', '250 mm', /γράφει «250 mm», το ευρετήριο λέει «31\/01\/2026»/], ['31/01/2026', '', /γράφει «»/], ['31/01/2026', '<tspan>31/01/2026</tspan>', /μόνο σε <text>/],
    ['data-metavlito="exagogi"', 'data-metavlito="diastasi"', /άγνωστο μεταβλητό πεδίο «diastasi»/], ['data-metavlito="exagogi"', 'data-metavlito="constructor"', /άγνωστο/], ['data-metavlito="exagogi"', "data-metavlito='exagogi'", /μόνο σε <text>/],
    ['<path d="M120', '<path data-metavlito="exagogi" d="M120', /μόνο σε <text>/]]) assert.throws(() => sxedioGiaApotypoma(svg.replace(apo, se), s), re, se);
  assert.equal(sxedioGiaApotypoma(SVG, lept('a1')), SVG, 'φύλλο χωρίς μεταβλητά πεδία: αποτύπωμα = sha256 του αρχείου');
});

test('ανέβασμα: ίδιος έλεγχος, και το φύλλο πρέπει να δηλώνει χιλιοστά', () => {
  const f = mkdtempSync(join(tmpdir(), 'leptomereies-'));
  try {
    const grapse = (svg, alla, k = { apotypoma: null }) => {   // χωρίς αποτύπωμα, όπως ένα πακέτο που δεν το ξέρει: δεκτό, αλλά δεν εγκρίνεται
      writeFileSync(join(f, 'a1.svg'), svg);
      writeFileSync(join(f, 'sxedia_index.json'), JSON.stringify({ v: 1, sxedia: [lept('a1', k, { sha256: sha(svg), bytes: Buffer.byteLength(svg), ...alla }), leipei('l1')] }));
    };
    grapse(SVG, {}, {});
    assert.deepEqual(Object.keys(etoimase(f).dedomena), ['index', kleidiFyllou(sha(SVG))]);
    // το αποτύπωμα μετριέται από το ίδιο το φύλλο, δεν πιστεύεται
    grapse(SVG, {}, { apotypoma: IFC.palio });
    assert.throws(() => etoimase(f), new RegExp(`το αποτύπωμα του σχεδίου είναι ${sha(SVG)}, το ευρετήριο γράφει ${IFC.palio}`));
    grapse(SVG.replace('<text>', '<text data-metavlito="exagogi">'));
    assert.throws(() => etoimase(f), /το μεταβλητό πεδίο «exagogi» γράφει «Λεπτομέρεια δοκιμής»/);
    grapse(SVG.replace(/ (width|height)="[^"]*"/g, ''));
    assert.throws(() => etoimase(f), /σε χιλιοστά/);
    grapse(SVG.replace('<text>', '<style>text{display:none}</style><text>'));
    assert.throws(() => etoimase(f), /δεν έχει <style>/);
    // η πινακίδα του φύλλου, ως κείμενο ή ως γράμματα-σχήματα με aria-label
    for (const pinakida of ['<text>ΠΡΟΧΕΙΡΟ, ΟΧΙ ΓΙΑ ΚΑΤΑΣΚΕΥΗ</text>', '<g aria-label="ΠΡΟΧΕΙΡΟ, ΟΧΙ ΓΙΑ ΚΑΤΑΣΚΕΥΗ"><path d="M0 0L1 1"/></g>']) {
      const proxeiro = SVG.replace('</svg>', `${pinakida}</svg>`);
      grapse(proxeiro);
      assert.doesNotThrow(() => etoimase(f), 'πρόχειρο φύλλο που το λέει και η πινακίδα του');
      grapse(proxeiro, { anatheorisi: 'C01' });
      assert.throws(() => etoimase(f), /γράφει «ΠΡΟΧΕΙΡΟ» μέσα στο φύλλο, ενώ η αναθεώρηση είναι C01/);
    }
    grapse(SVG.replace('<text>', '<!-- ΠΡΟΧΕΙΡΟ --><text>'), { anatheorisi: 'C01' });
    assert.doesNotThrow(() => etoimase(f), 'σχόλιο: δεν φαίνεται στο χαρτί');
  } finally { rmSync(f, { recursive: true, force: true }); }
});

// ---------- μοντέλο ----------
test('μοντέλο: ίδιο μόνο όταν ταιριάζει κάθε κτίριο· άλλο IFC = άλλαξε· άγνωστο ποτέ «ίδιο»', () => {
  const tora = [{ ktirio: 'A', arxeio: 'x.ifc', sha256: IFC.a }, { ktirio: 'Β', arxeio: 'y.ifc', sha256: IFC.b }];   // «A» λατινικό
  const m = (...z) => ({ ktiria: z.map(([k]) => k), montela: z.map(([ktirio, sha256]) => ({ ktirio, arxeio: 'd.ifc', sha256 })) });
  assert.equal(elegxosMontelou(m(['Α', IFC.a]), tora), 'idio');
  assert.equal(elegxosMontelou(m(['Α', IFC.a], ['Β', IFC.b]), tora), 'idio');
  assert.equal(elegxosMontelou(m(['Α', IFC.palio]), tora), 'allaxe');
  assert.equal(elegxosMontelou(m(['Γ', IFC.a], ['Β', IFC.palio]), tora), 'allaxe');
  assert.equal(elegxosMontelou(m(['Α', IFC.a], ['Γ', IFC.a]), tora), 'agnosto');
  assert.equal(elegxosMontelou({ ...m(['Α', IFC.a]), ktiria: ['Α', 'Β'] }, tora), 'agnosto', 'σχέδιο για δύο κτίρια με το IFC του ενός');
  for (const ktiria of [null, undefined, [], [...tora, tora[0]]]) assert.equal(elegxosMontelou(m(['Α', IFC.a]), ktiria), 'agnosto');
});

// ---------- σήμανση ----------
/** Τα στοιχεία όπου βρίσκεται κάθε κείμενο ενός SVG, χωρίς σχόλια και CDATA: [[κείμενο, [ετικέτες από τη ρίζα]]]. */
function keimenaMeThesi(svg) {
  const stoiva = [], out = [];
  for (const [, , telos, tag, , mono, keimeno] of svg.replace(/<\?[^]*?\?>|<!--[^]*?-->|<!\[CDATA\[[^]*?\]\]>/g, '').matchAll(/(<(\/?)([\w:-]+)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>)|([^<]+)/g)) {
    if (keimeno !== undefined) { if (keimeno.trim()) out.push([keimeno.trim(), [...stoiva]]); } else if (telos) assert.equal(stoiva.pop(), tag, 'σωστά κλεισμένο'); else if (!mono) stoiva.push(tag);
  }
  assert.deepEqual(stoiva, []);
  return out;
}
test('σήμανση: πάντα μέσα στη ρίζα και τελευταία· ποτέ σε σχόλιο, ποτέ κρυμμένη από ό,τι κληρονομεί', () => {
  const xala = SVG.replace('<svg ', '<svg fill-opacity="0" visibility="hidden" letter-spacing="-9" ').replace('</svg>', '<!-- </svg> --><g><text>τέλος</text></g></svg>\n');
  for (const svg of [SVG, xala]) {
    const k = keimenaMeThesi(meSimansi(svg, lept('a1'), 'allaxe', '01/02/2026 10:30'));
    const dika = k.slice(-4);
    assert.deepEqual(dika.map(([t]) => t.slice(0, 10)), ['ΠΡΟΧΕΙΡΟ', 'ΠΡΟΧΕΙΡΟ, ', 'DOK-a1 · P', 'ΤΟ ΜΟΝΤΕΛΟ']);
    for (const [t, thesi] of dika) assert.deepEqual(thesi.slice(0, 3), ['svg', 'svg', 'g'], t);
    assert.match(dika[2][0], /31\/01\/2026 · έλεγχος 01\/02\/2026 10:30$/);
  }
  const g = /<svg [^>]*font-weight="600"><g style="([^"]*)">/.exec(meSimansi(xala, lept('a1'), 'idio'))[1];
  for (const k of ['visibility:visible', 'fill-opacity:1', 'opacity:1', 'letter-spacing:normal']) assert.ok(g.split(';').includes(`${k}!important`), k);
  // ό,τι θα έστελνε τη σήμανση έξω από τη ρίζα απορρίπτεται και από τη σήμανση την ίδια
  for (const svg of [`${SVG}<!-- </svg> -->`, SVG.replace(/>[^]*/, '/>')]) assert.throws(() => meSimansi(svg, lept('a1'), 'idio'), /δεν τελειώνει με/);
  for (const x of ['<style>text{fill:#fff}</style>', '<svg:style/>', '<?xml-stylesheet href="#a"?>']) assert.match(aitiaArnisisKataskevis(SVG.replace('<text>', `${x}<text>`), lept('a1')), /<style>/);
  assert.equal(aitiaArnisisKataskevis(SVG.replace('<text>', '<text style="fill:#000">'), lept('a1')), null);
});

test('σήμανση: γράφεται μέσα στο SVG, στα περιθώρια, χωρίς να αλλάξει μέγεθος ή σχέδιο', () => {
  const s = lept('a1', {}, { kodikos: 'DOK-<1>&"' }), out = meSimansi(SVG, s, 'idio');
  assert.ok(out.includes('ΠΡΟΧΕΙΡΟ, όχι για κατασκευή'));
  assert.ok(out.includes('DOK-&#60;1&#62;&#38;&#34; · P01 · 1:5 · 31/01/2026'), 'κωδικός, αναθεώρηση, κλίμακα, ημερομηνία, με διαφυγή');
  assert.deepEqual(diastaseisSvg(out), diastaseisSvg(SVG));
  assert.equal(aitiaArnisisSvg(out), null);
  assert.ok(out.startsWith(SVG.slice(0, -'</svg>'.length)) && out.endsWith('</svg>'));
  // κάθε ζώνη και το κείμενό της: στα 6 έως 10 mm από την πάνω ή την κάτω άκρη, ούτε εκεί που κόβει ο εκτυπωτής ούτε πάνω στο σχέδιο
  const allaxe = meSimansi(SVG, s, 'allaxe'), apoAkri = (y0, y1) => (y0 < 148.5 ? [y0, y1] : [297 - y1, 297 - y0]);
  const zones = [...allaxe.matchAll(/<rect x="[\d.]+" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"[^>]*stroke-width="([\d.]+)"/g)].map(([, y, h, g]) => apoAkri(+y - g / 2, +y + +h + g / 2));
  const grammes = [...allaxe.matchAll(/<text x="[\d.]+" y="([\d.]+)" font-size="([\d.]+)"/g)].map(([, y, m]) => apoAkri(+y - 0.73 * m, +y + 0.21 * m));   // Arial: ύψος κεφαλαίων, κάτω ουρά
  assert.deepEqual([zones.length, grammes.length], [2, 3]);
  for (const [a, b] of [...zones, ...grammes]) assert.ok(a >= 6 && b <= 10, `${a} έως ${b} mm από την άκρη`);
  assert.throws(() => meSimansi('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"></svg>', s, 'idio'), /χιλιοστά/);
  const allo = meSimansi(SVG.replace('viewBox="0 0 420 297"', 'viewBox="-10 5 4200 2970"'), s, 'idio');
  assert.ok(allo.includes('<svg xmlns="http://www.w3.org/2000/svg" x="-10" y="5" width="4200" height="2970" viewBox="0 0 420 297"'), 'οι ζώνες σε mm χαρτιού με όποιο viewBox');
});

test('έγκριση με παλιό ή ανεπιβεβαίωτο μοντέλο: πουθενά πράσινο ή «για κατασκευή», σε φύλλο, σήμα και όνομα αρχείου', () => {
  const e = egkekrimeno(), PRASINO = '#14682f';
  assert.deepEqual([...Object.keys(KATASTASEIS_MONTELOU), null, undefined, 'άλλο'].map(m => katastasiFyllou(e, m)),
    ['egkrithike', 'egkrisi_palio', 'egkrisi_agnosto', 'egkrisi_elegxetai', 'egkrisi_elegxetai', 'egkrisi_elegxetai']);
  assert.ok(meSimansi(SVG, e, 'idio').includes(PRASINO) && meSimansi(SVG, e, 'idio').includes('ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ · Δοκιμή Μηχανικός'));
  for (const [m, zoni, lexi] of [['allaxe', 'ΕΓΚΡΙΣΗ ΓΙΑ ΠΑΛΙΟ ΜΟΝΤΕΛΟ, όχι για κατασκευή', 'ΠΑΛΙΟ ΜΟΝΤΕΛΟ'], ['agnosto', 'ΕΓΚΡΙΣΗ ΠΟΥ ΔΕΝ ΕΠΙΒΕΒΑΙΩΝΕΤΑΙ, όχι για κατασκευή', 'ΔΕΝ ΕΠΙΒΕΒΑΙΩΝΕΤΑΙ']]) {
    const k = keimenaSimansis(e, m), svg = meSimansi(SVG, e, m);
    assert.deepEqual([k.kyrio, k.ydatografima, k.egkrithike], [zoni, lexi, false], m);
    assert.ok(svg.includes(zoni) && svg.includes('#b00020') && !svg.includes(PRASINO) && !/ΕΓΚΡΙΘΗΚΕ|Δοκιμή Μηχανικός/.test(svg), `${m}: κόκκινη ζώνη, χωρίς όνομα που εγκρίνει`);
    assert.equal(KATASTASEIS_FYLLOU[katastasiFyllou(e, m)].sima, 'sfalma');
    assert.equal(onomaPdf(e, m), `DOK-e1_C01_${lexi.replaceAll(' ', '-')}.pdf`);
  }
  // χωρίς έγκριση το μοντέλο δεν αλλάζει την κατάσταση
  for (const s of [lept('a1'), lept('a1', {}, { anatheorisi: 'C01' }), leipei('l1')]) for (const m of ['idio', 'allaxe', 'agnosto', null]) assert.equal(katastasiFyllou(s, m), katastasiKataskevis(s));
});

test('σήμανση: «ΕΓΚΡΙΘΗΚΕ» μόνο με έγκριση· παλιό μοντέλο φαίνεται πάντα πάνω στο φύλλο', () => {
  const k = (s, m) => keimenaSimansis(s, m);
  assert.deepEqual(k(lept('a1'), 'idio'), { kyrio: 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή', taftotita: 'DOK-a1 · P01 · 1:5 · 31/01/2026', montelo: null, ydatografima: 'ΠΡΟΧΕΙΡΟ', egkrithike: false });
  const e = k(egkekrimeno(), 'idio');
  assert.equal(e.kyrio, 'ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ · Δοκιμή Μηχανικός, 01/02/2026');
  assert.equal(e.ydatografima, null);
  for (const s of [lept('a1'), egkekrimeno()]) {
    assert.match(meSimansi(SVG, s, 'allaxe'), /ΤΟ ΜΟΝΤΕΛΟ ΑΛΛΑΞΕ/);
    assert.match(meSimansi(SVG, s, 'agnosto'), /Δεν επιβεβαιώνεται/);
  }
  const pros = k(lept('a1', {}, { anatheorisi: 'C01' }), 'idio');
  assert.deepEqual([pros.kyrio, pros.ydatografima, pros.egkrithike], ['ΠΡΟΣ ΕΓΚΡΙΣΗ, όχι για κατασκευή', 'ΠΡΟΣ ΕΓΚΡΙΣΗ', false]);
  assert.doesNotMatch(meSimansi(SVG, lept('a1'), 'idio'), /ΕΓΚΡΙΘΗΚΕ/);
});

test('PDF: εικόνα έως 300 dpi μέσα στο όριο, σελίδα ακριβώς στο μέγεθος του φύλλου, όνομα με κατάσταση', () => {
  assert.deepEqual(megethosEikonas([25.4, 50.8], 1e9), [DPI_MEGISTO, 2 * DPI_MEGISTO]);
  for (const orio of Object.values(ORIO_PIXEL)) {
    const [w, h] = megethosEikonas([1189, 841], orio);
    assert.ok(w * h <= orio && Math.abs(w / h - 1189 / 841) < 0.001, `${w}×${h}`);
  }
  assert.match(new TextDecoder('latin1').decode(pdfMeEikona(new Uint8Array(3), 1, 1, [420, 297])), /\/MediaBox \[0 0 1190\.55 841\.89\]/);
  assert.equal(onomaPdf(lept('a1', {}, { kodikos: 'Λ 1/2' })), 'Λ-1-2_P01_ΠΡΟΧΕΙΡΟ.pdf');
  assert.equal(onomaPdf(egkekrimeno(), 'idio'), 'DOK-e1_C01_ΓΙΑ-ΚΑΤΑΣΚΕΥΗ.pdf');
  assert.equal(onomaPdf(lept('a1'), 'allaxe'), 'DOK-a1_P01_ΠΡΟΧΕΙΡΟ_ΠΑΛΙΟ-ΜΟΝΤΕΛΟ.pdf');
  assert.equal(onomaPdf(lept('a1', {}, { anatheorisi: 'C01' }), 'idio'), 'DOK-a1_C01_ΠΡΟΣ-ΕΓΚΡΙΣΗ.pdf');
});

// ---------- φίλτρα ----------
const OLA = [lept('a1'), lept('b1', { synergeia: ['mpeta', 'sideras'], katigoria: 'skales', ktiria: ['Β'], orofoi: ['-1'] }, { onoma: 'Σκάλα υπογείου' }),
  lept('g1', { synergeia: ['mpeta'], katigoria: 'mpeta', ktiria: ['Α', 'Β'], orofoi: [], montela: [{ ktirio: 'Α', arxeio: 'dokimi-a.ifc', sha256: IFC.a }, { ktirio: 'Β', arxeio: 'dokimi-b.ifc', sha256: IFC.b }] }), leipei('l1', { synergeia: ['mpeta'], katigoria: 'mpeta', orofoi: ['st', '10', '2'] })];
test('φίλτρα: μόνο όσες τιμές υπάρχουν, με σειρά· ίδια ομάδα = ή, διαφορετικές = και· σχέδιο για όλους τους ορόφους περνά πάντα', () => {
  const y = timesFiltron(OLA);
  assert.deepEqual(y, { synergeio: ['mpeta', 'ktistes', 'sideras'], ktirio: ['Α', 'Β'], orofos: ['-1', '1', '2', '10', 'st'], katigoria: ['toixoi', 'skales', 'mpeta'] });
  const f = q => filtrarismena(OLA, filtraApo(q, y)).map(s => s.id);
  assert.deepEqual(f(''), ['a1', 'b1', 'g1', 'l1']);
  assert.deepEqual(f('?f_synergeio=mpeta'), ['b1', 'g1', 'l1']);
  assert.deepEqual(f('?f_synergeio=mpeta,ktistes&f_ktirio=Α'), ['a1', 'g1', 'l1']);
  assert.deepEqual(f('?f_orofos=-1'), ['b1', 'g1']);
  assert.deepEqual(f('?f_q=ΣΚΑΛΑ υπόγειο'), ['b1'], 'χωρίς τόνους, κάθε λέξη όπου κι αν είναι');
  assert.deepEqual(f('?f_synergeio=allo&orofos=2'), ['a1', 'b1', 'g1', 'l1'], 'άγνωστη τιμή και ο όροφος άλλης σελίδας δεν κρύβουν τίποτα');
  assert.equal(meFiltra('?ergo=x&f_orofos=9', filtraApo('?f_ktirio=Β&f_q=ab', y)), `?ergo=x&${new URLSearchParams({ f_ktirio: 'Β', f_q: 'ab' })}`);
  assert.deepEqual(['-2', '-1', '0', '3', 'st'].map(onomaOrofou), ['2ο υπόγειο', 'Υπόγειο', 'Ισόγειο', '3ος όροφος', 'Στέγη']);
});

test('στο 3D, ευρετήριο: προαιρετικό πεδίο· λάθος του σταματά το ανέβασμα, δεν κλείνει τη σελίδα ούτε το φύλλο', () => {
  const M = { ktirio: 'Α', orofos: '1', stoixeia: [gid(1), gid(2)] };
  for (const [sto3d, prepei] of [[undefined, []], [null, []], [[], []], [[M], [M]], [[{ ...M, orofos: undefined, allo: 1 }], [{ ...M, orofos: null }]], [[M, { ...M, orofos: '2' }], [M, { ...M, orofos: '2' }]]]) {
    const { sxedia, lathi } = index(lept('a1', { sto3d }));
    assert.deepEqual([lathi, sxedia[0].kataskevi.sto3d], [[], prepei]);
  }
  for (const sto3d of [{}, 'όλα', [null], [M, M], [{ ...M, ktirio: 'Β' }], [{ ...M, orofos: 1 }], [{ ...M, orofos: 'πρώτος' }], [{ ...M, stoixeia: [] }], [{ ...M, stoixeia: ['x'] }], [{ ...M, stoixeia: [gid(1), gid(1)] }],
    [{ ...M, stoixeia: Array.from({ length: ORIO_STOIXEION + 1 }, (_, i) => gid(i)) }]]) {
    const { sxedia, lathi, sxima } = index(lept('a1', { sto3d }));
    assert.deepEqual([lathi.length, sxima, sxedia[0].kataskevi.sto3d], [1, [], []], JSON.stringify(sto3d));
    assert.match(lathi[0], /kataskevi\.sto3d/);
  }
  assert.match(index(leipei('l1', { sto3d: [M] })).lathi.join(), /που λείπει δεν δείχνει στο 3D/);
});

test('στο 3D, τίτλος φύλλου: ένα κουμπί, ή ένα για κάθε κτίριο και όροφο· χωρίς στοιχεία κανένα', () => {
  const syndesmoi = (sto3d, ergo = 'dokimi') => {
    const riza = pseytikoEggrafo().createElement('div'), s = index(lept('a1', { ktiria: ['Α', 'Β'], montela: ['Α', 'Β'].map(ktirio => ({ ktirio, arxeio: 'd.ifc', sha256: IFC.a })), sto3d }));
    assert.deepEqual(s.lathi, []);
    titlosLeptomereias(riza, s.sxedia[0], null, ergo);
    return ola(riza).filter(e => e.tagName === 'a').map(a => [a.textContent, a.href]);
  };
  const A = { ktirio: 'Α', orofos: '1', stoixeia: [gid(1)] }, B = { ktirio: 'Β', orofos: null, stoixeia: [gid(2), gid(3)] }, h = m => ftiaxeSyndesmoStoixeiou('dokimi', m.stoixeia);
  assert.deepEqual(syndesmoi([A]), [['Δείξ’ το στο 3D', h(A)]]);
  const dyo = syndesmoi([A, B]);
  assert.match(dyo[0][0], /^Στο 3D: Κτίριο Α, ./);
  assert.deepEqual([dyo[0][1], dyo[1]], [h(A), ['Στο 3D: Κτίριο Β', h(B)]]);
  assert.deepEqual([syndesmoi([]), syndesmoi(undefined), syndesmoi([A], null)], [[], [], []]);
});

test('κατάλογοι: κάθε συνεργείο και κατηγορία με όνομα, κάθε κατάσταση με λέξεις', () => {
  assert.equal(Object.keys(SYNERGEIA).length, 12);
  for (const p of [SYNERGEIA, KATIGORIES]) assert.equal(new Set(Object.values(p)).size, Object.keys(p).length);
  assert.deepEqual(Object.values(KATASTASEIS_KATASKEVIS).map(k => k.etiketa), ['ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ', 'ΠΡΟΣ ΕΓΚΡΙΣΗ, όχι για κατασκευή', 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή', 'Λείπει']);
  assert.ok(stoixeiaLeptomereias(lept('a1'), true).some(([k, v]) => k === 'Μοντέλο' && v.includes('dokimi-a.ifc')));
});

// ---------- λίστα, με ελάχιστο ψεύτικο DOM ----------
function pseytikoEggrafo() {
  const doc = { createElement(tag) {
    const e = { tagName: tag, ownerDocument: doc, children: [], attrs: {}, akroates: {}, className: '', textContent: '', value: '', hidden: false,
      setAttribute(k, v) { e.attrs[k] = v; }, removeAttribute(k) { delete e.attrs[k]; }, append(...c) { e.children.push(...c); },
      replaceChildren(...c) { e.children = c; }, addEventListener(t, f) { e.akroates[t] = f; } };
    return e;
  } };
  return doc;
}
const ola = e => [e, ...e.children.flatMap(ola)];
const keimeno = e => ola(e).map(x => x.textContent).join('');
/** Η λίστα σε ψεύτικο έγγραφο. apothiki: ψεύτικη τοπική αποθήκη. */
function stiseLista(sxedia, search = '?ergo=x', apothiki = pseytikiApothiki()) {
  const riza = pseytikoEggrafo().createElement('nav'), d = { q: search };
  const L = listaLeptomereion(riza, sxedia, { href: id => `?sxedio=${id}`, otanEpilogi() {}, search: () => d.q, allaxe: n => { d.q = n; }, apothiki });
  const tmimata = () => ola(riza).filter(e => e.className === 'sx-omada'), koumpiOmadas = t => ola(t).find(e => e.className === 'lp-anoigma');
  const omada = titlos => koumpiOmadas(tmimata().find(t => keimeno(koumpiOmadas(t)).startsWith(titlos)));
  return { riza, d, L, apothiki, omada, tmimata,
    titloi: () => ola(riza).filter(e => e.tagName === 'h2').map(keimeno),
    anoixtes: () => tmimata().map(t => { const a = koumpiOmadas(t).attrs['aria-expanded'] === 'true'; assert.equal(t.children[1].hidden, !a); return a; }),
    ana: v => { const s = ola(riza).find(e => e.tagName === 'select'); s.value = v; s.akroates.change(); },
    grapse: v => { const p = ola(riza).find(e => e.tagName === 'input'); p.value = v; p.akroates.input(); },
    syndesmoi: () => ola(riza).filter(e => e.tagName === 'a').map(a => a.href.replace('?sxedio=', '')),
    keimena: () => ola(riza).map(e => e.textContent), chip: x => ola(riza).find(e => e.className === 'k-chip' && e.textContent.startsWith(x)) };
}
const pseytikiApothiki = () => { const m = new Map(); return { m, getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); } }; };

test('φύλλο οπλισμού: τα μέλη που δείχνει περνούν όπως είναι, λάθος λίστα σβήνει μόνο το πεδίο', () => {
  const me = (meli, alla) => elegxosIndex({ v: 1, sxedia: [lept('o1', { synergeia: ['mpeta'], katigoria: 'oplismos', meli }, alla)] });
  assert.deepEqual(me(['T1.Κ91.0', 'T1.Κ92.0']).sxedia[0].kataskevi.meli, ['T1.Κ91.0', 'T1.Κ92.0']);
  for (const kako of ['T1.Κ91.0', ['T1.Κ91.0', 'T1.Κ91.0'], ['με κενό'], [''], [7], ['x'.repeat(81)]]) {
    const r = me(kako); assert.match(r.lathi.join(), /kataskevi\.meli/); assert.deepEqual([r.sxima, r.sxedia[0].kataskevi.meli], [[], []]);
  }
});

test('οπλισμός και καλούπια: δική τους ομάδα, αμέσως μετά το σκυρόδεμα, και ο έλεγχος δέχεται την κατηγορία', () => {
  const s = [lept('k1', { synergeia: ['mpeta'], katigoria: 'kaloupia' }), lept('o1', { synergeia: ['mpeta'], katigoria: 'oplismos' }), lept('m1', { synergeia: ['mpeta'], katigoria: 'mpeta' })];
  const lathi = []; s.forEach(x => elegxosKataskevis(x, l => lathi.push(l))); assert.deepEqual(lathi, []);
  const F = FILTRA.find(f => f.kleidi === 'katigoria');
  assert.deepEqual(omades(s, F, timesFiltron(s).katigoria, new Set()).map(o => [o.titlos, o.sxedia.map(x => x.id).join()]), [[KATIGORIES.mpeta, 'm1'], ['Οπλισμός', 'o1'], ['Καλούπια με ξύλο', 'k1']]);
});

test('φύλλα ανά κατοικία: κτίριο και όροφος μέσα στην κατηγορία, οι κατοικίες στη σειρά, και χωρίς το πεδίο τίποτα δεν αλλάζει', () => {
  const f = (id, ktiria, orofoi, katoikia) => lept(id, { katigoria: 'endodapedia', synergeia: ['ydraylikos'], ktiria, orofoi, montela: ktiria.map(ktirio => ({ ktirio, arxeio: `dokimi-${ktirio}.ifc`, sha256: IFC.a })), ...(katoikia !== undefined && { katoikia }) }, { onoma: `φύλλο ${id}` });
  const S = [f('b2', ['Β'], ['2'], 'Β-2.01'), f('a10', ['Α'], ['1'], 'Α-1.10'), f('a2', ['Α'], ['1'], 'Α-1.2'), f('mez', ['Α'], ['5', '4'], 'Α-4.01'), f('or', ['Α'], ['1']), f('pin', ['Α'], [], null), f('ola', ['Α', 'Β'], [])];
  const { sxedia, lathi } = elegxosIndex({ v: 1, sxedia: S });
  assert.deepEqual([lathi, sxedia.map(s => s.kataskevi.katoikia)], [[], ['Β-2.01', 'Α-1.10', 'Α-1.2', 'Α-4.01', null, null, null]]);
  const seira = (a, b) => (a === 'st') - (b === 'st') || Number(a) - Number(b), y = l => ypoomades(l, seira, onomaOrofou).map(o => [o.titlos, o.sxedia.map(s => s.id).join()]);
  assert.deepEqual(y(sxedia), [['Όλα τα κτίρια, όλοι οι όροφοι', 'ola'], ['Κτίριο Α, όλοι οι όροφοι', 'pin'], ['Κτίριο Α, 1ος όροφος', 'or,a2,a10'], ['Κτίριο Α, 4ος όροφος', 'mez'], ['Κτίριο Β, 2ος όροφος', 'b2']]);
  assert.deepEqual(y(sxedia.slice(4)), [[null, 'or,pin,ola']]);
  for (const katoikia of ['', 5, ['Α'], 'Α'.repeat(21)]) assert.match(elegxosIndex({ v: 1, sxedia: [f('x', ['Α'], ['1'], katoikia)] }).lathi.join(), /katoikia/);
  assert.deepEqual(filtrarismena(sxedia, filtraApo('?f_q=1.10', timesFiltron(sxedia))).map(s => s.id), ['a10'], 'η αναζήτηση βρίσκει την κατοικία');
  const l = stiseLista(sxedia); assert.equal(ola(l.riza).filter(e => e.tagName === 'h3').map(e => e.textContent).at(-1), 'Κτίριο Β, 2ος όροφος');
});

test('ένα φύλλο με κατοικία: υπότιτλοι κτιρίου και ορόφου μόνο στις ομάδες ανά κατηγορία, αλλού μία λίστα κατά κωδικό', () => {
  const f = (id, kodikos, katigoria, orofoi, katoikia) => lept(id, { katigoria, synergeia: ['ydraylikos'], ktiria: ['Α'], orofoi, ...(katoikia && { katoikia }) }, { kodikos });
  const { sxedia, lathi } = elegxosIndex({ v: 1, sxedia: [f('mez', 'D-01', 'endodapedia', ['4', '5'], 'Α-4.01'), f('p1', 'D-02', 'mpeta', ['5']), f('en', 'D-03', 'endodapedia', ['1']), f('p2', 'D-04', 'mpeta', ['1'])] });
  assert.deepEqual(lathi, []);
  const l = stiseLista(sxedia), ypotitloi = () => ola(l.riza).filter(e => e.className === 'lp-ypotitlos').map(e => e.textContent), DYO = ['Κτίριο Α, 1ος όροφος', 'Κτίριο Α, 4ος όροφος'];
  assert.deepEqual(ypotitloi(), DYO);
  for (const [ana, seira] of [['xoris', 'mez,p1,en,p2'], ['synergeio', 'mez,p1,en,p2'], ['orofos', 'en,p2,mez,mez,p1']]) {
    l.ana(ana);
    assert.deepEqual([ana, ypotitloi(), l.syndesmoi().join()], [ana, [], seira]);
  }
  l.ana('katigoria');
  assert.deepEqual(ypotitloi(), DYO);
});

test('ομάδες: κατά αριθμό φύλλου, με τα φύλλα ανά κτίριο μαζί· το πλήθος λέει και πόσα λείπουν', () => {
  const k = l => l.map(kodikos => ({ kodikos })).sort(kataKodiko).map(s => s.kodikos);
  assert.deepEqual(k(['XX-ZZ-9304', 'XX-B-9302', 'XX-ZZ-9301', 'XX-A-9302', 'D-02', 'ΣΚ', 'XX-ZZ-10001']), ['D-02', 'XX-ZZ-9301', 'XX-A-9302', 'XX-B-9302', 'XX-ZZ-9304', 'XX-ZZ-10001', 'ΣΚ']);
  assert.deepEqual([[lept('a1')], [lept('a1'), leipei('l1')], [leipei('l1'), leipei('l2'), lept('a1')]].map(plithos), ['1', '2, λείπει 1', '3, λείπουν 2']);
  const y = timesFiltron(OLA), ana = (kleidi, epileg = []) => omades(OLA, FILTRA.find(f => f.kleidi === kleidi), y[kleidi], new Set(epileg)).map(o => [o.titlos, o.sxedia.map(s => s.id).join()]);
  assert.deepEqual(ana('katigoria'), [[KATIGORIES.toixoi, 'a1'], [KATIGORIES.skales, 'b1'], [KATIGORIES.mpeta, 'g1,l1']], 'η σειρά του KATIGORIES, καμία κενή');
  assert.deepEqual(ana('orofos', ['-1', '2']), [['Υπόγειο', 'b1'], ['2ος όροφος', 'a1,l1'], ['Όλοι οι όροφοι', 'g1']], 'μόνο οι όροφοι του φίλτρου, και ό,τι ισχύει για όλους');
  assert.deepEqual(ana('xoris'), [[null, 'a1,b1,g1,l1']]);
  assert.deepEqual(omades([], undefined, undefined, undefined), []);
  assert.deepEqual([null, 'allo', 'orofos', 'xoris'].map(omadesAna), ['katigoria', 'katigoria', 'orofos', 'xoris']);
  assert.ok(OMADES_ANA.every(x => x === 'xoris' || FILTRA.some(f => f.kleidi === x)));
  for (const f of FILTRA) assert.ok(f.gia_oles || !OLA.some(s => !f.times(s).length), `${f.kleidi}: σχέδιο χωρίς τιμή θέλει όνομα ομάδας`);
});

test('λίστα: ομάδες ανά κατηγορία με πλήθος, σήμα σε κάθε γραμμή, φίλτρο στη διεύθυνση', () => {
  const l = stiseLista(OLA);
  assert.deepEqual(l.titloi(), ['Τοιχοποιία και θερμοπρόσοψη · 1', 'Σκάλες και κάγκελα · 1', 'Σκυρόδεμα και ξυλότυποι · 2, λείπει 1']);
  assert.deepEqual(l.syndesmoi(), ['a1', 'b1', 'g1'], 'κάθε σχέδιο μία φορά');
  assert.equal(l.keimena().filter(k => k === 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή').length, 3);
  for (const k of ['0 από 4 εγκεκριμένα για κατασκευή', '3 πρόχειρα · 1 λείπουν', 'Λείπουν ακόμη: 1']) assert.ok(l.keimena().includes(k), k);
  l.L.montela(id => (id === 'a1' ? 'allaxe' : 'agnosto'));
  assert.equal(l.keimena().filter(k => k === 'Το μοντέλο άλλαξε').length, 1);
  l.chip('Κτίστες').akroates.click();
  assert.equal(l.d.q, '?ergo=x&f_synergeio=ktistes');
  assert.deepEqual([l.syndesmoi(), l.titloi()], [['a1'], ['Τοιχοποιία και θερμοπρόσοψη · 1']]);
  assert.equal(l.chip('Κτίστες').attrs['aria-pressed'], 'true');
  assert.ok(l.keimena().includes('Δείχνει 1 από 4.'));
  l.d.q = '?ergo=x&f_ktirio=%CE%92';
  l.L.trexon(null);
  assert.deepEqual(l.titloi(), ['Σκάλες και κάγκελα · 1', 'Σκυρόδεμα και ξυλότυποι · 1'], '«πίσω»: τα φίλτρα της διεύθυνσης');
});

test('λίστα: «Ομάδες ανά» στη διεύθυνση, σχέδιο σε δύο συνεργεία φαίνεται και στα δύο', () => {
  const l = stiseLista(OLA), select = ola(l.riza).find(e => e.tagName === 'select');
  assert.deepEqual([select.value, select.children.map(o => o.textContent)], ['katigoria', ['Κατηγορία', 'Συνεργείο', 'Όροφος', 'Χωρίς']]);
  l.ana('synergeio');
  assert.equal(l.d.q, '?ergo=x&f_omades=synergeio');
  assert.deepEqual(l.titloi(), ['Καλουπατζήδες και μπετά · 3, λείπει 1', 'Κτίστες · 1', 'Σιδεράς και κάγκελα · 1']);
  assert.deepEqual(l.syndesmoi(), ['b1', 'g1', 'a1', 'b1']);
  l.L.trexon('b1');
  assert.equal(ola(l.riza).filter(e => e.attrs['aria-current']).length, 2, 'το ανοιχτό σχέδιο τονίζεται σε κάθε ομάδα του');
  l.chip('Σιδεράς').akroates.click();
  assert.deepEqual(l.titloi(), ['Σιδεράς και κάγκελα · 1'], 'μόνο τα συνεργεία του φίλτρου');
  ola(l.riza).find(e => e.textContent === 'Καθαρισμός φίλτρων').akroates.click();
  assert.equal(l.d.q, '?ergo=x&f_omades=synergeio', 'ο καθαρισμός αφορά τα φίλτρα');
  l.ana('xoris');
  assert.deepEqual([l.titloi(), l.syndesmoi()], [[], ['a1', 'b1', 'g1']]);
  l.d.q = '?ergo=x&f_omades=orofos';
  l.L.trexon(null);
  assert.deepEqual([select.value, l.titloi().at(-1)], ['orofos', 'Όλοι οι όροφοι · 1'], '«πίσω»');
  l.ana('katigoria');
  assert.equal(l.d.q, '?ergo=x', 'η προεπιλογή δεν γράφεται');
});

test('λίστα: κλειστές ομάδες μόνο στη συσκευή· ανοίγουν μόνες τους για το ανοιχτό σχέδιο και για ό,τι βρίσκει φίλτρο ή αναζήτηση', () => {
  const l = stiseLista(OLA), xana = () => stiseLista(OLA, '?ergo=x', l.apothiki);
  assert.deepEqual(l.anoixtes(), [true, true, true], 'όλες ανοιχτές στην αρχή');
  l.omada('Τοιχοποιία').akroates.click();
  l.omada('Σκάλες').akroates.click();
  assert.deepEqual([l.anoixtes(), l.d.q], [[false, false, true], '?ergo=x'], 'όχι στη διεύθυνση');
  assert.deepEqual(xana().anoixtes(), [false, false, true], 'το θυμάται η συσκευή');
  l.L.trexon('b1');
  assert.deepEqual(l.anoixtes(), [false, true, true], 'ανοίγει μόνο η ομάδα του σχεδίου');
  l.omada('Σκάλες').akroates.click();
  assert.deepEqual(l.anoixtes(), [false, false, true], 'κλείνει και με το σχέδιο ανοιχτό');
  l.L.trexon(null);
  l.grapse('Δοκιμή a1');
  assert.deepEqual([l.titloi().length, l.anoixtes()], [1, [true]], 'κανένα εύρημα σε κλειστή ομάδα');
  l.omada('Τοιχοποιία').akroates.click();
  assert.deepEqual(l.anoixtes(), [false]);
  l.grapse('');
  assert.deepEqual(l.anoixtes(), [false, false, true], 'μετά το φίλτρο, όπως τις άφησε ο χρήστης');
  l.grapse('Δοκιμή g1');
  l.omada('Σκυρόδεμα').akroates.click();
  l.grapse('');
  assert.deepEqual(l.anoixtes(), [false, false, true], 'ό,τι κλείνει με φίλτρο δεν μένει');
  l.omada('Τοιχοποιία').akroates.click();
  assert.deepEqual(xana().anoixtes(), [true, false, true]);
  l.ana('synergeio');
  assert.deepEqual(l.anoixtes(), [true, true, true], 'άλλες ομάδες, δικές τους κλειστές');
});

test('λίστα: αποθήκη που λείπει, γεμάτη ή με χαλασμένη τιμή δεν σταματά τίποτα', () => {
  const rixnei = () => { throw new Error('QuotaExceededError'); };
  for (const a of [null, { getItem: rixnei, setItem: rixnei }, { getItem: () => '{χαλασμένο', setItem() {} }, { getItem: () => '{"a":1}', setItem() {} }]) {
    const k = kleistesOmades(a);
    assert.equal(k.has('katigoria:toixoi'), false);
    k.orise('katigoria:toixoi', true);
    assert.equal(k.has('katigoria:toixoi'), true);
  }
});

test('λίστα: ό,τι λείπει ανοίγει μόνο του όταν το βρίσκει αναζήτηση ή φίλτρο, και μένει ανοιχτό αν το άνοιξε ο χρήστης', () => {
  const riza = pseytikoEggrafo().createElement('nav');
  let q = '?ergo=x';
  listaLeptomereion(riza, [...OLA, leipei('l2', { synergeia: ['plakas'] })], { href: id => `?sxedio=${id}`, otanEpilogi() {}, search: () => q, allaxe: n => { q = n; } });
  const leipoun = () => ola(riza).filter(e => e.className === 'lp-leipoun'), pedio = ola(riza).find(e => e.tagName === 'input');
  const grapse = t => { pedio.value = t; pedio.akroates.input(); };
  const klik = d => { d.children[0].akroates.click(); d.open = !d.open; };   // όπως ο browser: πρώτα το κλικ, μετά αλλάζει το open
  assert.deepEqual(leipoun().map(d => d.open), [false, false]);
  grapse('DOK-l');
  assert.deepEqual(leipoun().map(d => d.open), [true, true], 'όσα βρήκε η αναζήτηση φαίνονται');
  grapse('');
  assert.deepEqual(leipoun().map(d => d.open), [false, false], 'χωρίς αναζήτηση ξανά μαζεμένα');
  klik(leipoun()[0]);
  grapse('DOK-l1'); grapse('');
  assert.deepEqual(leipoun().map(d => d.open), [true, false], 'όποιο άνοιξε ο χρήστης μένει ανοιχτό');
  klik(leipoun()[0]);
  grapse('D'); grapse('');
  assert.deepEqual(leipoun().map(d => d.open), [false, false]);
});

test('λίστα: ο έλεγχος του μοντέλου αλλάζει μόνο τα σήματα και τη μέτρηση, όχι τα στοιχεία όπου είναι ο χρήστης', () => {
  const riza = pseytikoEggrafo().createElement('nav');
  const L = listaLeptomereion(riza, [egkekrimeno(), lept('p1', {}, { anatheorisi: 'C01' }), ...OLA], { href: id => `?sxedio=${id}`, otanEpilogi() {}, search: () => '?ergo=x', allaxe() {} });
  const stathera = () => ola(riza).filter(e => ['a', 'details', 'summary', 'button', 'input'].includes(e.tagName)), prin = stathera(), keimena = () => ola(riza).map(e => e.textContent);
  assert.ok(keimena().includes('0 από 6 εγκεκριμένα για κατασκευή') && keimena().includes('1 με έγκριση, ελέγχεται το μοντέλο · 1 προς έγκριση · 3 πρόχειρα · 1 λείπουν'), 'πριν διαβαστεί το 3D: δεν μετρά');
  assert.ok(!keimena().includes('ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ'));
  prin.find(e => e.tagName === 'details').open = true;
  L.montela(id => (['e1', 'a1'].includes(id) ? 'allaxe' : 'idio'));
  const meta = stathera();
  assert.equal(meta.length, prin.length);
  assert.ok(meta.every((e, i) => e === prin[i]), 'ίδια στοιχεία: εστίαση και ανοιχτά τμήματα μένουν');
  assert.deepEqual(['ΕΓΚΡΙΣΗ ΓΙΑ ΠΑΛΙΟ ΜΟΝΤΕΛΟ, όχι για κατασκευή', 'Το μοντέλο άλλαξε'].map(x => keimena().filter(k => k === x).length), [1, 1], 'ένα σήμα στο εγκεκριμένο, ένα στο πρόχειρο');
  assert.ok(keimena().includes('0 από 6 εγκεκριμένα για κατασκευή') && keimena().includes('1 με έγκριση για παλιό μοντέλο · 1 προς έγκριση · 3 πρόχειρα · 1 λείπουν'), 'παλιό μοντέλο: δεν μετρά στα εγκεκριμένα');
});

// ---------- σελίδα ----------
test('σελίδα: η σήμανση και ο έλεγχος πριν από χαρτί ή αρχείο ζουν στον κοινό φορτωτή, άρα ισχύουν και στα «Σχέδια άδειας»', () => {
  const k = ana('public/sxedia-fortotis.js');
  assert.match(k, /s\.kataskevi \? meSimansi\(/);
  assert.equal(k.match(/window\.print\(\)/g).length, 1);
  assert.match(k, /const typose = \(\) => dose\(\(\) => \{ epitrepseEktyposi\(true\); window\.print\(\); \}\);/);
  assert.equal(k.match(/epitrepseEktyposi\(true\)/g).length, 1, 'άδεια για χαρτί μόνο μετά τον έλεγχο (#1029)');
  assert.match(ana('public/sxedia.css'), /@media print\{[^]*body\[data-synergeio\]:not\(\[data-elegxthike\]\) #fyllo\{display:none!important\}/);
  for (const pedio of ['simansi', 'elegxosMontelou']) assert.ok(!(pedio in SELIDA_LEPTOMEREION), `${pedio}: όχι ανά σελίδα`);
});

test('φύλλα που πάνε μαζί: τα ονόματα των συνόλων στο ευρετήριο, λάθος όνομα δεν ρίχνει το φύλλο', () => {
  const me = mazi => elegxosIndex({ v: 1, sxedia: [lept('o1', { mazi })] });
  assert.deepEqual(me(['Σκάλα δοκιμής']).sxedia[0].kataskevi.mazi, ['Σκάλα δοκιμής']);
  for (const kako of ['Σκάλα', [''], [7], ['α', 'α'], ['α'.repeat(81)]]) {
    const r = me(kako);
    assert.match(r.lathi.join(), /kataskevi\.mazi/);
    assert.deepEqual([r.sxima, r.sxedia[0].kataskevi.mazi], [[], []]);
  }
  const l = [lept('3', { mazi: ['Α'] }), lept('2', { mazi: ['Β', 'Α'] }), lept('1', { mazi: ['Α', 'Β'] }), lept('4', { mazi: ['Β'] }), lept('5'), leipei('6', { mazi: ['Α'] })];
  const synola = id => synolaMazi(l, l.find(s => s.id === id)).map(o => [o.titlos, o.sxedia.map(s => s.id)]);
  assert.deepEqual(synola('1'), [['Α', ['2', '3']], ['Β', ['4']]], 'κατά κωδικό, το κοινό μία φορά, ό,τι λείπει όχι');
  assert.deepEqual(synola('4'), [['Β', ['1', '2']]]);
  assert.deepEqual([synola('5'), synolaMazi(l, null)], [[], []]);
});

test('σελίδα: ίδια ids με τα σχέδια άδειας, ίδιος φορτωτής, ποτέ markup, εντολές με το ίδιο εικονίδιο', () => {
  const ids = h => [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]), html = ana('public/leptomereies.html');
  assert.deepEqual(ids(html), ids(ana('public/sxedia.html')));
  assert.match(html, /<body data-selida="leptomereies"/);
  assert.match(html, /<script type="module" src="sxedia-fortotis\.js"><\/script>/);
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)|\son[a-z]+=|<iframe|<object|<embed/i);
  for (const a of ['leptomereies.js', 'leptomereies-koina.js', 'leptomereies-mazi.js', 'leptomereies-omades.js', 'leptomereies-plirofories.js', 'leptomereies-simansi.js', 'leptomereies-stoixeia.js', 'leptomereies-pdf.js', 'leptomereies-dwg.js']) {
    const k = ana(`public/${a}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/ \/\/ .*$/gm, '');
    assert.doesNotMatch(k, /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|document\.write|createContextualFragment/, a);
  }
  assert.deepEqual(SELIDA_LEPTOMEREION.entoles.map(x => [x.id, x.eikonidio, x.epiloges]), ENTOLES_SXEDION.map(x => [x.id, x.eikonidio, x.epiloges]));
  for (const x of SELIDA_LEPTOMEREION.entoles.filter(e => e.id !== 'sx-lista')) assert.ok(html.includes(`>${x.onoma}</button>`), x.onoma);
  assert.equal(FILTRA.length, 4);
});
