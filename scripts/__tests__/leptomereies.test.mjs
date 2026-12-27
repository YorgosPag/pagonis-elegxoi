// Λεπτομέρειες κατασκευής: το πεδίο kataskevi του ευρετηρίου, η έγκριση, ο έλεγχος μοντέλου, η σήμανση πάνω στο φύλλο, τα φίλτρα
// και η λίστα. Συνθετικά δεδομένα (ADR-0007). Η πραγματική σελίδα σε Chromium: selida_leptomereies.test.mjs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { FILTRA, elegxosMontelou, filtraApo, filtrarismena, listaLeptomereion, meFiltra, onomaOrofou, onomaPdf, SELIDA_LEPTOMEREION, stoixeiaLeptomereias, timesFiltron } from '../../public/leptomereies.js';
import { EIDOS_KATASKEVIS, KATASTASEIS_KATASKEVIS, KATIGORIES, SYNERGEIA, katastasiKataskevis } from '../../public/leptomereies-koina.js';
import { DPI_MEGISTO, megethosEikonas, ORIO_PIXEL } from '../../public/leptomereies-pdf.js';
import { keimenaSimansis, meSimansi } from '../../public/leptomereies-simansi.js';
import { ENTOLES_SXEDION } from '../../public/sxedia.js';
import { aitiaArnisisSvg, diastaseisSvg, elegxosIndex, tisAdeias, tisKataskevis } from '../../public/sxedia-koina.js';
import { pdfMeEikona } from '../../public/v3/exagogi_opsis.js';
import { etoimase } from '../sxedia.mjs';

const ana = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const sha = b => createHash('sha256').update(b).digest('hex');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297"><text>Λεπτομέρεια δοκιμής</text></svg>';
const IFC = { a: 'a'.repeat(64), b: 'b'.repeat(64), palio: '0'.repeat(64) };
const kataskevi = (alla = {}) => ({ synergeia: ['ktistes'], katigoria: 'toixoi', ktiria: ['Α'], orofoi: ['1', '2'], thesi: 'εξωτερικός τοίχος, άξονας 3',
  montela: [{ ktirio: 'Α', arxeio: 'dokimi-a.ifc', sha256: IFC.a }], egkrisi: null, ...alla });
const lept = (id, k = {}, alla = {}) => ({ id, eidos: EIDOS_KATASKEVIS, kodikos: `DOK-${id}`, onoma: `Δοκιμή ${id}`, klimaka: '1:5', katastasi: 'proxeiro', anatheorisi: 'P01',
  imerominia: '2026-01-31', pigi: 'συνθετικό μοντέλο', nomos: null, arxeio: `${id}.svg`, sha256: sha(SVG), bytes: Buffer.byteLength(SVG), kataskevi: kataskevi(k), ...alla });
const leipei = (id, k = {}) => lept(id, { montela: [], thesi: null, ...k }, { katastasi: 'leipei', anatheorisi: null, imerominia: null, pigi: null, arxeio: null, sha256: null, bytes: null });
const egkrisi = { onoma: 'Δοκιμή Μηχανικός', imerominia: '2026-02-01', sha256: sha(SVG) };
const egkekrimeno = (id = 'e1') => lept(id, { egkrisi }, { anatheorisi: 'C01', katastasi: 'etoimo' });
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
    [{ montela: [kataskevi().montela[0], kataskevi().montela[0]] }, /μία ανά κτίριο/],
  ]) assert.match(lathos(k), re, JSON.stringify(k));
  assert.match(lathos({}, { kataskevi: null }), /θέλει το πεδίο kataskevi/);
  assert.match(lathos({}, { kataskevi: [] }), /δεν είναι αντικείμενο/);
  assert.match(index(leipei('l', { montela: kataskevi().montela })).lathi.join(), /που λείπει δεν έχει μοντέλο/);
});

test('έγκριση: ποτέ χωρίς ρητό πεδίο, ποτέ σε άλλο φύλλο, και μόνο με αναθεώρηση C..', () => {
  const lathos = (k, alla) => index(lept('a1', k, alla)).lathi.join('\n');
  assert.match(lathos({}, { anatheorisi: 'C01' }), /χωρίς έγκριση για κατασκευή θέλει P01/);
  assert.match(lathos({}, { katastasi: 'etoimo' }), /χωρίς έγκριση/);
  assert.match(lathos({ egkrisi }, {}), /εγκεκριμένο για κατασκευή θέλει C01/);
  assert.match(lathos({ egkrisi }, { anatheorisi: 'C01' }), /με έγκριση για κατασκευή το σχέδιο είναι «etoimo»/);
  assert.match(lathos({ egkrisi: { ...egkrisi, sha256: IFC.palio } }, { anatheorisi: 'C01' }), /σε άλλο φύλλο/);
  assert.match(lathos({ egkrisi: { sha256: sha(SVG) } }, { anatheorisi: 'C01' }), /egkrisi/);
  assert.match(index(leipei('l', { egkrisi })).lathi.join(), /που λείπει δεν εγκρίνεται/);
  assert.equal(katastasiKataskevis({ ...egkekrimeno(), sha256: IFC.palio }), 'proxeiro', 'νέο φύλλο: η παλιά έγκριση δεν μετρά');
});

test('ανέβασμα: ίδιος έλεγχος, και το φύλλο πρέπει να δηλώνει χιλιοστά', () => {
  const f = mkdtempSync(join(tmpdir(), 'leptomereies-'));
  try {
    const grapse = svg => {
      writeFileSync(join(f, 'a1.svg'), svg);
      writeFileSync(join(f, 'sxedia_index.json'), JSON.stringify({ v: 1, sxedia: [lept('a1', {}, { sha256: sha(svg), bytes: Buffer.byteLength(svg) }), leipei('l1')] }));
    };
    grapse(SVG);
    assert.deepEqual(Object.keys(etoimase(f).dedomena), ['index', 'a1']);
    grapse(SVG.replace(/ (width|height)="[^"]*"/g, ''));
    assert.throws(() => etoimase(f), /σε χιλιοστά/);
  } finally { rmSync(f, { recursive: true, force: true }); }
});

// ---------- μοντέλο ----------
test('μοντέλο: ίδιο μόνο όταν ταιριάζει κάθε κτίριο· άλλο IFC = άλλαξε· άγνωστο ποτέ «ίδιο»', () => {
  const tora = [{ ktirio: 'A', arxeio: 'x.ifc', sha256: IFC.a }, { ktirio: 'Β', arxeio: 'y.ifc', sha256: IFC.b }];   // «A» λατινικό
  const m = (...z) => z.map(([ktirio, sha256]) => ({ ktirio, arxeio: 'd.ifc', sha256 }));
  assert.equal(elegxosMontelou(m(['Α', IFC.a]), tora), 'idio');
  assert.equal(elegxosMontelou(m(['Α', IFC.a], ['Β', IFC.b]), tora), 'idio');
  assert.equal(elegxosMontelou(m(['Α', IFC.palio]), tora), 'allaxe');
  assert.equal(elegxosMontelou(m(['Γ', IFC.a], ['Β', IFC.palio]), tora), 'allaxe');
  assert.equal(elegxosMontelou(m(['Α', IFC.a], ['Γ', IFC.a]), tora), 'agnosto');
  for (const ktiria of [null, undefined, [], [...tora, tora[0]]]) assert.equal(elegxosMontelou(m(['Α', IFC.a]), ktiria), 'agnosto');
});

// ---------- σήμανση ----------
test('σήμανση: γράφεται μέσα στο SVG, στα περιθώρια, χωρίς να αλλάξει μέγεθος ή σχέδιο', () => {
  const s = lept('a1', {}, { kodikos: 'DOK-<1>&"' }), out = meSimansi(SVG, s, 'idio');
  assert.ok(out.includes('ΠΡΟΧΕΙΡΟ, όχι για κατασκευή'));
  assert.ok(out.includes('DOK-&#60;1&#62;&#38;&#34; · P01 · 1:5 · 31/01/2026'), 'κωδικός, αναθεώρηση, κλίμακα, ημερομηνία, με διαφυγή');
  assert.deepEqual(diastaseisSvg(out), diastaseisSvg(SVG));
  assert.equal(aitiaArnisisSvg(out), null);
  assert.ok(out.startsWith(SVG.slice(0, -'</svg>'.length)) && out.endsWith('</svg>'));
  for (const [, y] of out.matchAll(/<rect x="[\d.]+" y="([\d.]+)"/g)) assert.ok(+y + 7 <= 10 || +y >= 287, `η ζώνη μένει στο περιθώριο των 10 mm: ${y}`);
  assert.throws(() => meSimansi('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"></svg>', s, 'idio'), /χιλιοστά/);
  const allo = meSimansi(SVG.replace('viewBox="0 0 420 297"', 'viewBox="-10 5 4200 2970"'), s, 'idio');
  assert.ok(allo.includes('<svg xmlns="http://www.w3.org/2000/svg" x="-10" y="5" width="4200" height="2970" viewBox="0 0 420 297"'), 'οι ζώνες σε mm χαρτιού με όποιο viewBox');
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
  assert.equal(k(egkekrimeno(), 'allaxe').ydatografima, 'ΠΑΛΙΟ ΜΟΝΤΕΛΟ');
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
  assert.equal(onomaPdf(egkekrimeno()), 'DOK-e1_C01_ΓΙΑ-ΚΑΤΑΣΚΕΥΗ.pdf');
});

// ---------- φίλτρα ----------
const OLA = [lept('a1'), lept('b1', { synergeia: ['mpeta', 'sideras'], katigoria: 'skales', ktiria: ['Β'], orofoi: ['-1'] }, { onoma: 'Σκάλα υπογείου' }),
  lept('g1', { synergeia: ['mpeta'], katigoria: 'mpeta', ktiria: ['Α', 'Β'], orofoi: [] }), leipei('l1', { synergeia: ['mpeta'], katigoria: 'mpeta', orofoi: ['st', '10', '2'] })];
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

test('κατάλογοι: κάθε συνεργείο και κατηγορία με όνομα, κάθε κατάσταση με λέξεις', () => {
  assert.equal(Object.keys(SYNERGEIA).length, 12);
  for (const p of [SYNERGEIA, KATIGORIES]) assert.equal(new Set(Object.values(p)).size, Object.keys(p).length);
  assert.deepEqual(Object.values(KATASTASEIS_KATASKEVIS).map(k => k.etiketa), ['ΕΓΚΡΙΘΗΚΕ ΓΙΑ ΚΑΤΑΣΚΕΥΗ', 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή', 'Λείπει']);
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
test('λίστα: ομάδα ανά συνεργείο, σχέδιο σε δύο συνεργεία, σήμα σε κάθε γραμμή, φίλτρο στη διεύθυνση', () => {
  const riza = pseytikoEggrafo().createElement('nav');
  let q = '?ergo=x';
  const L = listaLeptomereion(riza, OLA, { href: id => `?sxedio=${id}`, otanEpilogi() {}, search: () => q, allaxe: n => { q = n; } });
  const omades = () => ola(riza).filter(e => e.tagName === 'h2').map(e => e.textContent), syndesmoi = () => ola(riza).filter(e => e.tagName === 'a').map(a => a.href);
  const keimena = () => ola(riza).map(e => e.textContent), chip = t => ola(riza).find(e => e.className === 'k-chip' && e.textContent.startsWith(t));
  assert.deepEqual(omades(), ['Καλουπατζήδες και μπετά', 'Κτίστες', 'Σιδεράς και κάγκελα']);
  assert.deepEqual(syndesmoi(), ['?sxedio=b1', '?sxedio=g1', '?sxedio=a1', '?sxedio=b1']);
  assert.equal(keimena().filter(k => k === 'ΠΡΟΧΕΙΡΟ, όχι για κατασκευή').length, 4);
  for (const k of ['0 από 4 εγκεκριμένα για κατασκευή', '3 πρόχειρα · 1 λείπουν', 'Λείπουν ακόμη: 1']) assert.ok(keimena().includes(k), k);
  L.trexon('b1');
  assert.equal(ola(riza).filter(e => e.attrs['aria-current']).length, 2, 'το ανοιχτό σχέδιο τονίζεται σε κάθε ομάδα του');
  L.montela(id => (id === 'a1' ? 'allaxe' : 'agnosto'));
  assert.equal(keimena().filter(k => k === 'Το μοντέλο άλλαξε').length, 1);
  chip('Κτίστες').akroates.click();
  assert.equal(q, '?ergo=x&f_synergeio=ktistes');
  assert.deepEqual(syndesmoi(), ['?sxedio=a1']);
  assert.equal(chip('Κτίστες').attrs['aria-pressed'], 'true');
  assert.ok(keimena().includes('Δείχνει 1 από 4.'));
  q = '?ergo=x&f_ktirio=%CE%92';
  L.trexon(null);
  assert.deepEqual(omades(), ['Καλουπατζήδες και μπετά', 'Σιδεράς και κάγκελα'], '«πίσω»: τα φίλτρα της διεύθυνσης');
});

// ---------- σελίδα ----------
test('σελίδα: ίδια ids με τα σχέδια άδειας, ίδιος φορτωτής, ποτέ markup, εντολές με το ίδιο εικονίδιο', () => {
  const ids = h => [...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]), html = ana('public/leptomereies.html');
  assert.deepEqual(ids(html), ids(ana('public/sxedia.html')));
  assert.match(html, /<body data-selida="leptomereies"/);
  assert.match(html, /<script type="module" src="sxedia-fortotis\.js"><\/script>/);
  assert.doesNotMatch(html, /<script(?![^>]*\ssrc=)|\son[a-z]+=|<iframe|<object|<embed/i);
  for (const a of ['leptomereies.js', 'leptomereies-koina.js', 'leptomereies-simansi.js', 'leptomereies-pdf.js']) {
    const k = ana(`public/${a}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/ \/\/ .*$/gm, '');
    assert.doesNotMatch(k, /innerHTML|outerHTML|insertAdjacentHTML|DOMParser|document\.write|createContextualFragment/, a);
  }
  assert.deepEqual(SELIDA_LEPTOMEREION.entoles.map(x => [x.id, x.eikonidio, x.epiloges]), ENTOLES_SXEDION.map(x => [x.id, x.eikonidio, x.epiloges]));
  for (const x of SELIDA_LEPTOMEREION.entoles.filter(e => e.id !== 'sx-lista')) assert.ok(html.includes(`>${x.onoma}</button>`), x.onoma);
  assert.equal(FILTRA.length, 4);
});
