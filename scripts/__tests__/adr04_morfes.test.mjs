// ADR-0004: κάθε μορφή αρχείου που γράφει ή δέχεται η σελίδα είναι διεθνές πρότυπο. Μια νέα λειτουργία δεν εισάγει
// δική της μορφή: αν χρειαστεί νέα, μπαίνει πρώτα στον κατάλογο ΜΟΡΦΕΣ με το πρότυπό της.
// Σάρωση τριών σημείων όπου εμφανίζεται μορφή: τύπος MIME, `accept` επιλογής αρχείου (χαρακτηριστικό, ιδιότητα ή
// setAttribute) και κατάληξη ονόματος αρχείου για κατέβασμα (όποια κι αν είναι η γραφή: '…', "…", `${…}.x`, μεταβλητή).
// Η σάρωση του κώδικα γίνεται με λεκτική ανάλυση (lexeis_js.mjs), όχι με regex πάνω στη γραμμή. Όπως οι μεγάλες ομάδες κρατούν allowlist τύπων περιεχομένου (OWASP File Upload Cheat Sheet).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ekfrasi, grammiThesis, jsArxeiou, lexeis, symvoloseiresEkfrasis } from './lexeis_js.mjs';

const RIZA = join(import.meta.dirname, '..', '..');

/** Μορφή (κατάληξη ή τύπος MIME) → πρότυπο. */
export const MORFES = Object.freeze({
  bcfzip: 'BCF 2.1 / 3.0 (buildingSMART)',
  bcf: 'BCF 2.1 / 3.0 (buildingSMART)',
  zip: 'ISO/IEC 21320-1 (δοχείο του BCF)',
  png: 'ISO/IEC 15948 (PNG)',
  pdf: 'ISO 32000 (PDF)',
  glb: 'ISO/IEC 12113 (glTF 2.0, Khronos)',
  json: 'ECMA-404 / RFC 8259 (JSON)',
  csv: 'RFC 4180 (CSV, πίνακας χιλιοστών, ADR-0025)',
  'text/csv': 'RFC 4180 (CSV, πίνακας χιλιοστών, ADR-0025)',
  xlsx: 'ISO/IEC 29500 (Office Open XML, πίνακας ποσοστών και προμετρήσεις, ADR-0035)',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'ISO/IEC 29500 (Office Open XML, πίνακας ποσοστών και προμετρήσεις, ADR-0035)',
  'image/png': 'ISO/IEC 15948 (PNG)',
  'image/jpeg': 'ISO/IEC 10918 (JPEG, εικόνα μέσα στο PDF)',
  'image/svg+xml': 'W3C SVG 1.1 (φύλλα της άδειας, ADR-0019)',
  'font/woff2': 'W3C WOFF 2.0 (γράμματα της σελίδας, ADR-0021)',
  'application/pdf': 'ISO 32000 (PDF)',
  'application/octet-stream': 'RFC 2046 (γενικός τύπος για κατέβασμα του .bcfzip)',
});
export const ANOTATO_MORFON = 17;

/** Μορφές χωρίς διεθνές πρότυπο: μόνο με δικό τους ADR που λέει γιατί. Μόνο λήψη, ποτέ πηγή δεδομένων της σελίδας. */
export const EXAIRESEIS = Object.freeze({
  'image/vnd.dwg': 'κλειστή μορφή της Autodesk, το σχέδιο CAD που ζητά το γραφείο (ADR-0033)',
});
export const ANOTATO_EXAIRESEON = 1;

const MIME = /['"`]((?:image|application|text|model|audio|video|font)\/[a-z0-9.+-]+)['"`]/gi;
const ACCEPT = /\baccept\s*=\s*["']([^"']*)["']/g;

const MIME_OLO = /^(?:image|application|text|model|audio|video|font)\/[a-z0-9.+-]+$/i;
const KATALIXI_TELOS = /\.([a-z0-9]{2,6})$/i;

/** Μορφές ανά αρχείο: [{arxeio, grammi, morfi}]. */
export function morfes(arxeia) {
  const ev = [];
  const eidame = new Set();
  for (const [arxeio, keimeno] of Object.entries(arxeia)) {
    const arxeiou = [];
    const vale = (grammi, morfi) => {
      const kleidi = `${arxeio}:${grammi}:${morfi.toLowerCase()}`;
      if (!eidame.has(kleidi)) { eidame.add(kleidi); arxeiou.push({ arxeio, grammi, morfi: morfi.toLowerCase() }); }
    };
    const valeAccept = (grammi, timi) => { for (const k of timi.split(',')) if (k.trim()) vale(grammi, k.trim().replace(/^\./, '')); };
    // 1. Η σήμανση HTML (έξω από τα <script>), γραμμή γραμμή: accept="…" και τύποι MIME.
    const js = jsArxeiou(arxeio, keimeno);
    if (arxeio !== '' && js !== keimeno) {
      const simansi = [...keimeno].map((c, i) => (c === '\n' || js[i] === ' ' ? c : ' ')).join('');
      simansi.split('\n').forEach((g, i) => {
        for (const m of g.matchAll(MIME)) vale(i + 1, m[1]);
        for (const m of g.matchAll(ACCEPT)) valeAccept(i + 1, m[1]);
      });
    }
    // 2. Ο κώδικας JS με λεκτική ανάλυση (χωρίς σχόλια): MIME σε κάθε συμβολοσειρά, σήμανση μέσα σε συμβολοσειρά,
    //    onoma('…'), και accept / download όπως κι αν γραφτούν.
    const { symvoloseires, theseis, kodikas } = lexeis(js);
    const grammi = n => grammiThesis(js, theseis[n]);
    symvoloseires.forEach((s, n) => {
      if (MIME_OLO.test(s)) vale(grammi(n), s);
      for (const m of s.matchAll(ACCEPT)) valeAccept(grammi(n), m[1]);
    });
    for (const m of kodikas.matchAll(/(?<![\w$.])onoma\s*\(\s*"#(\d+)"\s*\)/g)) {
      if (/^[a-z0-9]{2,6}$/i.test(symvoloseires[m[1]])) vale(grammi(m[1]), symvoloseires[m[1]]);
    }
    const idiotita = onoma => new RegExp(`\\.\\s*${onoma}\\s*=(?!=)|(?<![\\w$.])${onoma}\\s*:|"#(\\d+)"\\s*:`, 'g');
    const setAttr = /\bsetAttribute(?:NS)?\s*\(\s*(?:[^,()]*,\s*)?"#(\d+)"\s*,/g;
    const theseisIdiotitas = onoma => [
      ...[...kodikas.matchAll(idiotita(onoma))].filter(m => m[1] === undefined || symvoloseires[m[1]].toLowerCase() === onoma),
      ...[...kodikas.matchAll(setAttr)].filter(m => symvoloseires[m[1]].toLowerCase() === onoma),
    ].map(m => m.index + m[0].length);
    for (const t of theseisIdiotitas('accept')) {
      for (const n of symvoloseiresEkfrasis(kodikas, ekfrasi(kodikas, t))) valeAccept(grammi(n), symvoloseires[n]);
    }
    for (const t of theseisIdiotitas('download')) {
      for (const n of symvoloseiresEkfrasis(kodikas, ekfrasi(kodikas, t))) {
        const m = KATALIXI_TELOS.exec(symvoloseires[n]);
        if (m) vale(grammi(n), m[1]);
      }
    }
    ev.push(...arxeiou.sort((a, b) => a.grammi - b.grammi));
  }
  return ev;
}

export const agnostes = (ev, katalogos) => ev.filter(e => !Object.hasOwn(katalogos, e.morfi));

function kodikasSelidas() {
  const lista = execFileSync('git', ['ls-files', 'public'], { cwd: RIZA, encoding: 'utf8' }).split('\n')
    .filter(a => /\.(?:m?js|html)$/.test(a) && !/\/vendor\/|three-/.test(a));
  return Object.fromEntries(lista.map(a => [a, readFileSync(join(RIZA, a), 'utf8')]));
}

test('ADR-0004 μορφές: βρίσκει MIME, accept, onoma() και κατάληξη κατεβάσματος', () => {
  const keimeno = [
    `new Blob([b], { type: 'Image/PNG' }); x = "text/x-dika-mou";`,
    `el.innerHTML = '<input type="file" accept=".bcfzip, .DWG,">';`,
    `katevase(() => ({ onoma: onoma('xyz') }));`,
    `a.download = 'themata_' + id + '.abc';`,
    `document.querySelector('.bar'); prosonoma('kmz'); onoma ( 'kml' )`,
  ].join('\n');
  const ev = morfes({ 'a.js': keimeno });
  assert.deepEqual(ev.map(e => `${e.grammi}:${e.morfi}`),
    ['1:image/png', '1:text/x-dika-mou', '2:bcfzip', '2:dwg', '3:xyz', '4:abc', '5:kml']);
  assert.deepEqual(agnostes(ev, MORFES).map(e => e.morfi), ['text/x-dika-mou', 'dwg', 'xyz', 'abc', 'kml']);
});

test('ADR-0004 μορφές: πιάνει κάθε γραφή του download και του accept, όχι σχόλια', () => {
  const k = keimeno => morfes({ 'a.js': keimeno }).map(e => `${e.grammi}:${e.morfi}`);
  assert.deepEqual(k('a.download = "x.dwg";'), ['1:dwg']);
  assert.deepEqual(k('a.download=`${n}.xyz`;'), ['1:xyz']);
  assert.deepEqual(k("const onomaArxeiou = 'sxedio' + '.dxf';\na.href = u;\na.download = onomaArxeiou;"), ['1:dxf']);
  assert.deepEqual(k("a.setAttribute('download', `k_${id}.kmz`);"), ['1:kmz']);
  assert.deepEqual(k("Object.assign(a, { href: u, download: 'x.3dm' });"), ['1:3dm']);
  assert.deepEqual(k("const b = new Blob([x], { type: 'application/octet-stream' });\na.download =\n  'x' +\n  '.skp';"),
    ['1:application/octet-stream', '4:skp']);
  assert.deepEqual(k("input.setAttribute('accept', '.dwg,.dxf');"), ['1:dwg', '1:dxf']);
  assert.deepEqual(k("input.accept = ['.ifc', 'model/x-dika'].join(',');"), ['1:model/x-dika', '1:ifc']);
  assert.deepEqual(k("const t = 'application/' + 'vnd.dika';"), []);
  assert.deepEqual(k("// a.download = 'x.dwg'\n/* input.accept = '.dwg' */ const s = 'download'; a.download = arxeio;"), []);
  assert.deepEqual(morfes({ 'a.html': '<p>a.download = "x.dwg"</p>\n<script>\na.download = "y.rvt";</script>' })
    .map(e => `${e.grammi}:${e.morfi}`), ['3:rvt']);
  assert.deepEqual(morfes({ 'b.html': '<link type="image/svg+xml">\n<input accept=".ifc">\n<script>// <input accept=".dwg"> type="image/x-sxolio"\n</script>' })
    .map(e => `${e.grammi}:${e.morfi}`), ['1:image/svg+xml', '2:ifc']);
  assert.deepEqual(k("onoma('arxeio.pdf'); onoma('toolongname'); onoma(x)"), []);
});

test('ADR-0004 μορφές: η σελίδα γράφει και δέχεται μόνο μορφές του καταλόγου', () => {
  const ev = agnostes(morfes(kodikasSelidas()), { ...MORFES, ...EXAIRESEIS });
  assert.deepEqual(ev.map(e => `${e.arxeio}:${e.grammi} ${e.morfi}`), [],
    'νέα μορφή: πρώτα στον κατάλογο ΜΟΡΦΕΣ με το διεθνές πρότυπό της (ADR-0004)');
});

test('ADR-0004 μορφές: ο κατάλογος έχει πρότυπο, χρήση και όριο', () => {
  const xrisi = new Set(morfes(kodikasSelidas()).map(e => e.morfi));
  assert.ok(Object.keys(MORFES).length <= ANOTATO_MORFON);
  for (const [m, protypo] of Object.entries(MORFES)) {
    assert.match(protypo, /(?:ISO|ECMA|RFC|BCF|W3C)/, `${m}: λείπει το πρότυπο`);
    assert.ok(xrisi.has(m), `${m}: δεν χρησιμοποιείται πια· βγάλ' το από τον κατάλογο`);
  }
  assert.ok(Object.keys(EXAIRESEIS).length <= ANOTATO_EXAIRESEON);
  for (const [m, logos] of Object.entries(EXAIRESEIS)) {
    const adr = logos.match(/ADR-(\d{4})/)?.[1];
    assert.ok(adr && readdirSync(join(RIZA, 'docs', 'adr')).some(f => f.startsWith(`${adr}-`)), `${m}: η εξαίρεση θέλει δικό της ADR`);
    assert.ok(xrisi.has(m), `${m}: δεν χρησιμοποιείται πια· βγάλ' το από τις εξαιρέσεις`);
  }
});
