// ΟΜΑΔΑ-01: μητρώο μελών ανά έργο — δύο «Νέστορας Παγώνης» φαίνονται παντού διαφορετικά.
// Ψεύτικα email μόνο (example), κανένα τηλέφωνο: τα αληθινά στοιχεία μπαίνουν μόνο στη βάση με το scripts/meli.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { arxika, kelyfos } from '../../public/kelyfos.js';
import { MEGISTI_EIKONA, RIZA, egkyriEikona, egkyroMelos, emfanisiMelous, idioMe, kleidiMelous, mitrooApo, omadaMeMitroo, onomaMelous, xristisMeMitroo } from '../../public/meli.js';
import { analyse, dataUrlEikonas, MEGISTA_BYTES, mikrografia } from '../meli.mjs';
import { asfalisFoto } from '../../public/kelyfos.js';
import { onomaSyntakti } from '../gefyra_thematon.mjs';

const A = 'nestoras.a@dokimi.example', B = 'nestoras.b@dokimi.example';
const NESTORAS_GR = { onoma: 'Νέστορας Παγώνης', patronymo: 'Γρηγορίου', idiotita: 'Οικονομολόγος' };
const NESTORAS_GE = { onoma: 'Νέστορας Παγώνης', patronymo: 'του Γεωργίου', idiotita: 'Αρχιτέκτονας μηχανικός' };
const mitroo = () => mitrooApo({ [kleidiMelous(A)]: NESTORAS_GR, [kleidiMelous(B)]: NESTORAS_GE });

test('εμφάνιση: όνομα (του πατρώνυμο) · ιδιότητα· δύο ίδια ονόματα ⇒ διαφορετικά κείμενα', () => {
  assert.equal(emfanisiMelous(NESTORAS_GE), 'Νέστορας Παγώνης (του Γεωργίου) · Αρχιτέκτονας μηχανικός');
  assert.equal(emfanisiMelous(NESTORAS_GR), 'Νέστορας Παγώνης (του Γρηγορίου) · Οικονομολόγος');
  assert.notEqual(emfanisiMelous(NESTORAS_GR), emfanisiMelous(NESTORAS_GE));
  assert.notEqual(onomaMelous(NESTORAS_GR), onomaMelous(NESTORAS_GE));
  assert.equal(emfanisiMelous({ onoma: '  Γιώργος   Π. ' }), 'Γιώργος Π.');
  assert.equal(emfanisiMelous({ onoma: 'Α', idiotita: 'Μηχανικός' }), 'Α · Μηχανικός');
});

test('egkyroMelos: μόνο onoma / patronymo / idiotita, όρια, κανένα email ή τηλέφωνο', () => {
  assert.equal(egkyroMelos({ patronymo: 'Γεωργίου' }), null, 'χωρίς όνομα');
  assert.equal(egkyroMelos({ onoma: 'Χ', email: 'x@y.gr' }), null, 'άλλο πεδίο');
  assert.equal(egkyroMelos({ onoma: 'Χ', tel: '6900000000' }), null);
  assert.equal(egkyroMelos({ onoma: 'x@dokimi.example' }), null);
  assert.equal(egkyroMelos({ onoma: 'Χ', idiotita: 'τηλ 6912345678' }), null);
  assert.equal(egkyroMelos({ onoma: 'Χ'.repeat(61) }), null);
  assert.equal(egkyroMelos({ onoma: '<b>Χ</b>' }), null);
  assert.equal(egkyroMelos([]), null);
  assert.deepEqual({ ...egkyroMelos({ onoma: 'Χ', patronymo: 'της Μαρίας', idiotita: '' }) }, { onoma: 'Χ', patronymo: 'Μαρίας' });
});

test('mitrooApo: κλειδιά όπως το epitrepomenoi· άκυρα παραλείπονται', () => {
  assert.equal(RIZA, 'meli');
  assert.equal(kleidiMelous(' Nestoras.A@Dokimi.example '), 'nestoras,a@dokimi,example');
  assert.equal(kleidiMelous('όχι email'), null);
  const m = mitrooApo({ [kleidiMelous(A)]: NESTORAS_GR, 'xoris-papaki': NESTORAS_GE, [kleidiMelous(B)]: { onoma: '' } });
  assert.deepEqual([...m.keys()], [kleidiMelous(A)]);
  assert.equal(mitrooApo(null).size, 0);
});

test('Ομάδα: το μητρώο υπερισχύει του ονόματος του ergo.js· τα άλλα πεδία μένουν· όσοι λείπουν προστίθενται', () => {
  const omada = [
    { onoma: 'Νέστορας Παγώνης', idiotita: 'παλιό', foto: 'data:image/png;base64,AA', email: A },
    { onoma: 'Γιώργος', idiotita: 'Μηχανικός', email: 'allos@dokimi.example' },
  ];
  const nea = omadaMeMitroo(omada, mitroo());
  assert.deepEqual(nea.map(m => m.onoma), ['Νέστορας Παγώνης (του Γρηγορίου)', 'Γιώργος', 'Νέστορας Παγώνης (του Γεωργίου)']);
  assert.deepEqual(nea.map(m => m.idiotita), ['Οικονομολόγος', 'Μηχανικός', 'Αρχιτέκτονας μηχανικός']);
  assert.equal(nea[0].foto, omada[0].foto);
  assert.equal(nea[2].email, undefined, 'κανένα email από το μητρώο στη σελίδα');
  assert.equal(omada[0].onoma, 'Νέστορας Παγώνης', 'ο αρχικός πίνακας μένει ίδιος');
  assert.equal(omadaMeMitroo(omada, new Map()), omada);
  assert.deepEqual(omadaMeMitroo(undefined, new Map()), []);
});

test('συνδεδεμένος χρήστης / συγγραφέας: από το μητρώο, όχι από το όνομα Google· ≤ 80 χαρακτήρες', () => {
  const m = mitroo();
  const a = xristisMeMitroo({ onoma: 'Nestoras Pagonis', email: A.toUpperCase() }, m);
  const b = xristisMeMitroo({ onoma: 'Nestoras Pagonis', email: B }, m);
  assert.equal(a.onoma, 'Νέστορας Παγώνης (του Γρηγορίου) · Οικονομολόγος');
  assert.equal(b.onoma, 'Νέστορας Παγώνης (του Γεωργίου) · Αρχιτέκτονας μηχανικός');
  assert.notEqual(a.onoma, b.onoma);
  assert.equal(xristisMeMitroo({ onoma: 'Άγνωστος', email: 'x@dokimi.example' }, m).onoma, 'Άγνωστος');
  assert.equal(xristisMeMitroo(null, m), null);
  const makry = mitrooApo({ [kleidiMelous(A)]: { onoma: 'Ο'.repeat(60), patronymo: 'Π'.repeat(40), idiotita: 'Ι'.repeat(60) } });
  assert.ok(xristisMeMitroo({ onoma: '', email: A }, makry).onoma.length <= 80);
  // Telegram / GitHub (gefyra_thematon.mjs): ο συντάκτης περνά όπως είναι, άρα και εκεί διαφέρουν
  assert.notEqual(onomaSyntakti(a.onoma), onomaSyntakti(b.onoma));
});

test('idioMe: εντοπίζει άλλο μέλος με ίδια εμφάνιση (όχι τον εαυτό του)', () => {
  const m = mitroo();
  assert.equal(idioMe(m, kleidiMelous(B), NESTORAS_GE), null);
  assert.equal(idioMe(m, 'neos@dokimi,example', { ...NESTORAS_GE, onoma: 'νέστορας παγώνης' }), kleidiMelous(B));
  assert.equal(idioMe(m, 'neos@dokimi,example', { onoma: 'Νέστορας Παγώνης' }), null);
});

test('scripts/meli.mjs: ανάλυση ορισμάτων', () => {
  assert.deepEqual(analyse(['lista']), { entoli: 'lista' });
  assert.deepEqual(analyse(['afairese', B]), { entoli: 'afairese', kleidi: kleidiMelous(B) });
  const o = analyse(['orise', B, 'Νέστορας Παγώνης', 'Γεωργίου', 'Αρχιτέκτονας μηχανικός']);
  assert.equal(o.kleidi, kleidiMelous(B));
  assert.equal(emfanisiMelous(o.melos), 'Νέστορας Παγώνης (του Γεωργίου) · Αρχιτέκτονας μηχανικός');
  assert.deepEqual({ ...analyse(['orise', B, 'Χ']).melos }, { onoma: 'Χ' });
  assert.throws(() => analyse(['orise', B]), /Άκυρα στοιχεία/);
  assert.throws(() => analyse(['orise', 'xoris', 'Χ']), /Μη έγκυρο email/);
  assert.throws(() => analyse(['kati']), /Χρήση/);
  assert.throws(() => analyse(['lista', 'perito']), /Χρήση/);
});

test('κέλυφος: δύο ίδια ονόματα φαίνονται διαφορετικά στο «Ομάδα»· αρχικά από το όνομα μόνο', () => {
  assert.equal(arxika('Νέστορας Παγώνης (του Γεωργίου) · Αρχιτέκτονας μηχανικός'), 'ΝΠ');
  assert.equal(arxika('Γιώργος'), 'Γ');
  // ελάχιστο ψεύτικο DOM, όπως στο kelyfos.test.mjs
  const doc = {
    createElement(tag) {
      const e = { tagName: tag.toUpperCase(), ownerDocument: doc, children: [], attrs: {}, dataset: {}, className: '', textContent: '', hidden: false,
        classList: { add: (...k) => { e.className = [...new Set([...e.className.split(' ').filter(Boolean), ...k])].join(' '); } },
        setAttribute(k, v) { e.attrs[k] = String(v); }, getAttribute(k) { return e.attrs[k] ?? null; },
        append(...c) { e.children.push(...c); }, replaceChildren() { e.children = []; }, addEventListener() {} };
      return e;
    },
    querySelectorAll: () => [],
  };
  const h = doc.createElement('header');
  const ola = e => [e, ...e.children.flatMap(ola)];
  const me = (e, kl) => ola(e).find(x => x.className.split(' ').includes(kl));
  const omada = omadaMeMitroo([{ onoma: 'Νέστορας Παγώνης', email: A }, { onoma: 'Νέστορας Παγώνης', email: B }], mitroo())
    .map(m => ({ onoma: m.onoma, rolos: m.idiotita, email: m.email }));
  kelyfos(h, { selida: 'elegxoi', omada });
  const grammes = ola(h).filter(x => x.className === 'k-pop-melos').map(li => `${me(li, 'k-pop-onoma').textContent} · ${me(li, 'k-pop-rolos').textContent}`);
  assert.deepEqual(grammes, ['Νέστορας Παγώνης (του Γρηγορίου) · Οικονομολόγος', 'Νέστορας Παγώνης (του Γεωργίου) · Αρχιτέκτονας μηχανικός']);
});

test('κανόνες meli/$ergo: ανάγνωση μόνο με πρόσβαση στο έργο, καμία γραφή από τη σελίδα, μόνο τα τρία πεδία', () => {
  const R = JSON.parse(readFileSync(new URL('../../database.rules.json', import.meta.url), 'utf8')).rules;
  const M = R.meli.$ergo;
  assert.equal(M['.read'], R.erga.$ergo['.read']);
  assert.equal(M['.write'], false);
  assert.equal(R.meli['.write'], undefined);
  assert.equal(M.$email['.write'], undefined);
  assert.deepEqual(Object.keys(M.$email).filter(k => !k.startsWith('.')).sort(), ['$allo', 'eikona', 'idiotita', 'onoma', 'patronymo']);
  assert.equal(M.$email.$allo['.validate'], false);
  assert.match(M.$email.onoma['.validate'], /<= 60/);
  assert.match(M.$email.patronymo['.validate'], /<= 40/);
  assert.match(M.$email.eikona['.validate'], new RegExp(`<= ${MEGISTI_EIKONA}\\b`));
  assert.match(M.$email.eikona['.validate'], /data:image/);
});

test('fortotis.js: μητρώο μία φορά πριν από την εκκίνηση· κανένα στοιχείο στο repo', () => {
  const k = readFileSync(new URL('../../public/fortotis.js', import.meta.url), 'utf8');
  assert.match(k, /X\.xristis = xristisMeMitroo\(stoixeiaXristi\(xristis\), mitroo\)/);
  assert.match(k, /E\.omada = omadaMeMitroo\(E\.omada, mitroo\)/);
  assert.match(k, /xekina\(apotelesma\.val\(\), xristis, await mitroo\)/);
  assert.equal((k.match(/diavaseMitroo\(db\)/g) || []).length, 2, 'ο ορισμός και μία ανάγνωση');   // ζητείται μαζί με τα δεδομένα
  for (const f of ['../../public/meli.js', '../meli.mjs']) {
    const s = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.doesNotMatch(s, /@(?!dokimi\.example)[a-z0-9-]+\.[a-z]/i, `${f}: κανένα email`);
    assert.doesNotMatch(s, /\b69\d{8}\b|\b2\d{9}\b/, `${f}: κανένα τηλέφωνο`);
  }
});

// ΟΜΑΔΑ-01 (προσθήκη 23/12): εικόνα μέλους (avatar) μόνο στη βάση, ως μικρογραφία data URL· χωρίς εικόνα, αρχικά.
const EIK = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';

test('εικόνα μέλους: μόνο data URL jpeg/webp/png, ως ~20 KB· άκυρη παραλείπεται, το μέλος μένει', () => {
  assert.equal(egkyriEikona(EIK), EIK);
  assert.equal(egkyriEikona('data:image/webp;base64,UklGRg=='), 'data:image/webp;base64,UklGRg==');
  for (const kako of ['https://x.example/a.jpg', 'javascript:alert(1)', 'data:image/svg+xml;base64,PHN2Zz4=',
    'data:text/html;base64,PGI+', `data:image/jpeg;base64,${'A'.repeat(MEGISTI_EIKONA)}`, 42]) {
    assert.equal(egkyriEikona(kako), null, String(kako).slice(0, 30));
  }
  assert.equal(egkyroMelos({ ...NESTORAS_GE, eikona: EIK }).eikona, EIK);
  const xoris = egkyroMelos({ ...NESTORAS_GE, eikona: 'javascript:x' });
  assert.equal(xoris.onoma, 'Νέστορας Παγώνης');
  assert.equal(xoris.eikona, undefined);
  assert.equal(emfanisiMelous({ ...NESTORAS_GE, eikona: EIK }), emfanisiMelous(NESTORAS_GE));
  assert.equal(asfalisFoto(EIK), EIK, 'το κέλυφος τη δέχεται');
});

test('Ομάδα: η εικόνα του μητρώου γίνεται foto· χωρίς εικόνα μένει το foto του ergo.js ή τα αρχικά', () => {
  const m = mitrooApo({ [kleidiMelous(A)]: NESTORAS_GR, [kleidiMelous(B)]: { ...NESTORAS_GE, eikona: EIK } });
  const o = omadaMeMitroo([{ onoma: 'Ν', email: A, foto: 'https://x.example/p.jpg' }, { onoma: 'Ν', email: B }], m);
  assert.equal(o[0].foto, 'https://x.example/p.jpg');
  assert.equal(o[1].foto, EIK);
  const prostheto = omadaMeMitroo([], m);
  assert.equal(prostheto.find(x => x.onoma.includes('Γεωργίου')).foto, EIK);
  assert.equal(prostheto.find(x => x.onoma.includes('Γρηγορίου')).foto, undefined);
});

test('scripts/meli.mjs: εντολές eikona / xoris-eikona και έλεγχος μεγέθους', () => {
  assert.deepEqual(analyse(['eikona', B, 'C:/x/foto.jpeg']), { entoli: 'eikona', kleidi: kleidiMelous(B), arxeio: 'C:/x/foto.jpeg' });
  assert.deepEqual(analyse(['xoris-eikona', B]), { entoli: 'xoris-eikona', kleidi: kleidiMelous(B) });
  assert.throws(() => analyse(['eikona', B]), /Χρήση/);
  assert.throws(() => analyse(['eikona', B, 'a', 'b']), /Χρήση/);
  assert.match(dataUrlEikonas(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), /^data:image\/jpeg;base64,/);
  assert.throws(() => dataUrlEikonas(Buffer.alloc(MEGISTA_BYTES + 1)));
  assert.throws(() => dataUrlEikonas(Buffer.alloc(0)));
  assert.ok(Math.ceil(MEGISTA_BYTES / 3) * 4 + 23 <= MEGISTI_EIKONA, 'ό,τι περνά το script χωρά στους κανόνες');
});

test('σμίκρυνση (μόνο Windows): εικόνα 300×200 → 128×128 jpeg κάτω από 20 KB', { skip: process.platform !== 'win32' }, async () => {
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { spawnSync } = await import('node:child_process');
  const f = mkdtempSync(join(tmpdir(), 'meli-'));
  try {
    const apo = join(f, 'a.png');
    const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
      'Add-Type -AssemblyName System.Drawing; $b = New-Object System.Drawing.Bitmap 300, 200; $b.Save($env:MELI_T); $b.Dispose()'],
    { windowsHide: true, env: { ...process.env, MELI_T: apo } });
    assert.equal(r.status, 0);
    const url = mikrografia(apo);
    assert.equal(egkyriEikona(url), url);
    const b = Buffer.from(url.split(',')[1], 'base64');
    assert.ok(b.length <= MEGISTA_BYTES);
    const sof = b.indexOf(Buffer.from([0xff, 0xc0]));
    assert.deepEqual([b.readUInt16BE(sof + 5), b.readUInt16BE(sof + 7)], [128, 128]);
  } finally { rmSync(f, { recursive: true, force: true }); }
});
