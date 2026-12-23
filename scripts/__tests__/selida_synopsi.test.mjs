// #112 σημ. 1 και 5: η σύνοψη της σελίδας ελέγχων σε μία γραμμή με σήματα. Το πρώτο κομμάτι της κεντρικής πρότασης,
// το σήμα του οικοπέδου και το σήμα του ΧΕΙΡΟΤΕΡΟΥ ορόφου φαίνονται πάντα. Η παράγραφος ανοίγει με κλικ (details).
// Στατικός έλεγχος του παραγόμενου public/index.html: η simataSynopsis βγαίνει από τη σελίδα και τρέχει με ψεύτικα δεδομένα.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const PUBLIC = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
const HTML = readFileSync(join(PUBLIC, 'index.html'), 'utf8');

function synartisi(E) {
  const arxi = HTML.indexOf('const SOVAROTITA'), telos = HTML.indexOf('\nfunction header()', arxi);
  assert.ok(arxi > 0 && telos > arxi, 'η simataSynopsis δεν βρέθηκε στο index.html');
  const STN = { ok: ['✓', 'Εντάξει'], warn: ['!', 'Προσοχή'], fail: ['✗', 'Δεν περνά'], info: ['i', 'Πληροφορία'], na: ['–', 'Χωρίς στοιχεία'] };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return new Function('STN', 'esc', 'md', 'E', `${HTML.slice(arxi, telos)}\nreturn simataSynopsis;`)(STN, esc, md, E);
}
const E = { orofoi: [{ f: 0, name: 'Ισόγειο' }, { f: 1, name: '1ος' }, { f: 2, name: '2ος' }, { f: 3, name: '3ος' }] };
const HEAD = 'Περιθώριο δόμησης **31,41 τ.μ.** (σενάριο Β) · **2,45** αν μετρήσουν και οι ημιυπαίθριοι · Υβριδικό';

test('#112: η σύνοψη είναι details: η γραμμή είναι το summary (#find) και η παράγραφος το #fpar', () => {
  assert.match(HTML, /<details id="fdet"><summary id="find">[^<]*<\/summary><p id="fpar"><\/p><\/details>/);
  assert.match(HTML, /\$\('#find'\)\.innerHTML = simataSynopsis\(v\);/);
  assert.match(HTML, /\$\('#fpar'\)\.innerHTML = md\(v\.headline \|\| ''\);/);
  assert.doesNotMatch(HTML, /<p id="find">/);
});

test('#112: η γραμμή κρατά μόνο το πρώτο κομμάτι της πρότασης, με τα έντονα', () => {
  const h = synartisi(E)({ headline: HEAD, orofoi: {} });
  assert.match(h, /Περιθώριο δόμησης <b>31,41 τ\.μ\.<\/b> \(σενάριο Β\)/);
  assert.doesNotMatch(h, /2,45|Υβριδικό/);
});

test('#112 σημ. 5: φαίνεται ο χειρότερος όροφος (Δεν περνά > Προσοχή) με «+N» για τους υπόλοιπους', () => {
  const h = synartisi(E)({ headline: HEAD, plot: { st: 'ok', badge: 'εντάξει' },
    orofoi: { 0: { st: 'warn', badge: '2 οριακοί' }, 1: { st: 'fail', badge: '1 ημιυπ. < 35%' }, 2: { st: 'ok' }, 3: { st: 'fail', badge: 'x' } } });
  assert.match(h, /class="chip s-ok"[^>]*>✓ Οικόπεδο: εντάξει</);
  assert.match(h, /class="chip s-fail"[^>]*>✗ 1ος: 1 ημιυπ\. &lt; 35% · \+1 όροφοι</);
  assert.doesNotMatch(h, /2 οριακοί/);
});

test('#112: όλοι οι όροφοι εντάξει ⇒ ένα σήμα· χωρίς οικόπεδο και ορόφους ⇒ μόνο η πρόταση', () => {
  const f = synartisi(E);
  assert.match(f({ headline: HEAD, orofoi: { 0: { st: 'ok' }, 1: { st: 'ok' } } }), /chip s-ok[^>]*>✓ Όλοι οι όροφοι: εντάξει</);
  const keno = f({ headline: '', orofoi: {} });
  assert.doesNotMatch(keno, /chip/);
});

test('#112: στην εκτύπωση κρύβεται μόνο το κλειστό «Λεπτομέρειες», όχι η γραμμή της σύνοψης', () => {
  assert.match(HTML, /@media print\{#synd:not\(\[open\]\),\.pod \.team\{display:none\}\}/);
});
