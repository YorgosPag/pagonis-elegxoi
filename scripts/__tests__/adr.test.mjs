// ADR-01: κάθε ADR στο docs/adr/ έχει τη δομή MADR 4 του προτύπου και δείχνει τον έλεγχό του· το ευρετήριο
// (docs/adr/README.md) είναι πλήρες, με σωστή κατάσταση, και οι λίστες «Χωρίς έλεγχο ακόμη» / «Μερικός έλεγχος» συμφωνούν με τα ADR.
// Πρώτα οι κανόνες σε συνθετικά ADR (ότι πιάνουν τα λάθη), μετά στον αληθινό φάκελο.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RIZA = fileURLToPath(new URL('../../', import.meta.url));
const FAKELOS = join(RIZA, 'docs', 'adr');

const ONOMA = /^(\d{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const TMIMATA = ['## Πλαίσιο και πρόβλημα', '## Επιλογές που εξετάστηκαν', '## Απόφαση', '### Συνέπειες', '### Έλεγχος'];
const KATASTASEIS = /^(?:προτεινόμενη|αποδεκτή|απορρίφθηκε|καταργήθηκε|αντικαταστάθηκε από ADR-(\d{4}))$/;
const XORIS = /χωρίς έλεγχο ακόμη/i;
const DIADROMI = /`((?:scripts|\.github|\.githooks|public|docs)\/[^`\s]+)`/g;

/** Το κείμενο ενός τμήματος (ως την επόμενη επικεφαλίδα ίδιου ή ανώτερου επιπέδου). */
function tmima(md, titlos) {
  const epipedo = titlos.indexOf(' ');
  const grammes = md.split(/\r?\n/);
  const i = grammes.findIndex(g => g.trim() === titlos);
  if (i < 0) return null;
  const telos = grammes.findIndex((g, j) => j > i && /^#+ /.test(g) && g.indexOf(' ') <= epipedo);
  return grammes.slice(i + 1, telos < 0 ? undefined : telos).join('\n');
}

/** Είδος ελέγχου ενός ADR: 'xoris' | 'merikos' | 'plires'. */
function eidosElegxou(md) {
  const e = tmima(md, '### Έλεγχος') || '';
  if (XORIS.test(e)) return 'xoris';
  return /Λείπει/.test(e) ? 'merikos' : 'plires';
}

/**
 * @param {Record<string, string>} arxeia  όνομα αρχείου → κείμενο (τα .md του docs/adr)
 * @param {(p: string) => boolean} yparxei  διαδρομή από τη ρίζα του repo → υπάρχει;
 * @returns {string[]} λάθη (κενό = εντάξει)
 */
function elegxosAdr(arxeia, yparxei) {
  const lathi = [];
  const adr = Object.keys(arxeia).filter(f => f !== 'README.md').sort();
  if (!('README.md' in arxeia)) lathi.push('λείπει το README.md (ευρετήριο)');
  const arithmoi = [];
  for (const f of adr) {
    const m = ONOMA.exec(f);
    if (!m) { lathi.push(`${f}: όνομα όχι NNNN-titlos.md`); continue; }
    arithmoi.push(Number(m[1]));
  }
  arithmoi.forEach((n, i) => { if (n !== i) lathi.push(`αρίθμηση: περίμενα ${String(i).padStart(4, '0')}, βρήκα ${String(n).padStart(4, '0')}`); });
  const katastasi = {};
  for (const f of adr.filter(x => ONOMA.test(x))) {
    const md = arxeia[f];
    const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(md);
    if (!fm) { lathi.push(`${f}: λείπει το μπλοκ status/date πάνω`); continue; }
    const pedio = k => (new RegExp(`^${k}:\\s*(.+)$`, 'm').exec(fm[1]) || [])[1]?.trim();
    const st = pedio('status'), dt = pedio('date');
    const protypo = f.startsWith('0000-');
    if (protypo ? st !== 'πρότυπο' : !KATASTASEIS.test(st || '')) lathi.push(`${f}: άκυρη κατάσταση «${st}»`);
    const ant = KATASTASEIS.exec(st || '');
    if (ant?.[1] && !adr.some(x => x.startsWith(`${ant[1]}-`))) lathi.push(`${f}: αντικαταστάθηκε από ADR-${ant[1]} που δεν υπάρχει`);
    katastasi[f] = st;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dt || '')) lathi.push(`${f}: άκυρη ημερομηνία «${dt}»`);
    if (!/^# \S/m.test(md.slice(fm[0].length))) lathi.push(`${f}: λείπει ο τίτλος (# …)`);
    for (const t of TMIMATA) if (tmima(md, t) == null) lathi.push(`${f}: λείπει το τμήμα «${t}»`);
    if (protypo) continue;
    const e = tmima(md, '### Έλεγχος') || '';
    const diadromes = [...e.matchAll(DIADROMI)].map(x => x[1]);
    for (const p of diadromes) if (!yparxei(p)) lathi.push(`${f}: ο έλεγχος δείχνει ${p} που δεν υπάρχει`);
    if (!XORIS.test(e) && !diadromes.length) lathi.push(`${f}: ο «Έλεγχος» δεν δείχνει τεστ ούτε γράφει «χωρίς έλεγχο ακόμη»`);
  }
  const readme = arxeia['README.md'] || '';
  const sxeseis = new Set([...readme.matchAll(/\]\(([^)#\s]+\.md)\)/g)].map(x => x[1]));
  for (const s of sxeseis) if (!(s in arxeia)) lathi.push(`README.md: σύνδεσμος σε ${s} που δεν υπάρχει`);
  for (const f of adr.filter(x => ONOMA.test(x) && !x.startsWith('0000-'))) {
    const grammi = readme.split(/\r?\n/).find(g => g.startsWith('|') && g.includes(`](${f})`));
    if (!grammi) { lathi.push(`README.md: λείπει η γραμμή του ${f} στον πίνακα`); continue; }
    const kelia = grammi.split('|').map(x => x.trim()).filter(Boolean);
    if (kelia.at(-1) !== katastasi[f]) lathi.push(`README.md: ${f} κατάσταση «${kelia.at(-1)}», στο ADR «${katastasi[f]}»`);
  }
  const lista = titlos => new Set([...(tmima(readme, titlos) || '').matchAll(/\]\(([^)]+\.md)\)/g)].map(x => x[1]));
  for (const [titlos, eidos] of [['## Χωρίς έλεγχο ακόμη', 'xoris'], ['## Μερικός έλεγχος', 'merikos']]) {
    const sto = lista(titlos);
    const prepei = new Set(adr.filter(f => ONOMA.test(f) && !f.startsWith('0000-') && eidosElegxou(arxeia[f]) === eidos));
    for (const f of prepei) if (!sto.has(f)) lathi.push(`README.md: το ${f} λείπει από τη λίστα «${titlos.slice(3)}»`);
    for (const f of sto) if (!prepei.has(f)) lathi.push(`README.md: το ${f} δεν ανήκει στη λίστα «${titlos.slice(3)}»`);
  }
  return lathi;
}

// ── συνθετικά ADR ──
const kalo = (titlos, elegxos, status = 'αποδεκτή') => `---\nstatus: ${status}\ndate: 2026-01-02\n---\n\n# ${titlos}\n\n` +
  `## Πλαίσιο και πρόβλημα\n\nx\n\n## Επιλογές που εξετάστηκαν\n\n* α\n\n## Απόφαση\n\nα\n\n### Συνέπειες\n\n* x\n\n### Έλεγχος\n\n${elegxos}\n`;
const PROTYPO = kalo('Πρότυπο', 'περιγραφή', 'πρότυπο');
const readmeGia = (grammes, xoris = [], merikos = []) => `# ADR\n\n| ADR | Απόφαση | Κατάσταση |\n|---|---|---|\n${grammes.join('\n')}\n\n` +
  `## Χωρίς έλεγχο ακόμη\n\n${xoris.map(f => `* [x](${f})`).join('\n')}\n\n## Μερικός έλεγχος\n\n${merikos.map(f => `* [x](${f})`).join('\n')}\n`;
const yparxei = p => p === 'scripts/__tests__/a.test.mjs';

test('συνθετικό: σωστός φάκελος ⇒ κανένα λάθος (πλήρης, μερικός, χωρίς έλεγχο)', () => {
  const a = {
    '0000-protypo.md': PROTYPO,
    '0001-ena.md': kalo('Ένα', '`scripts/__tests__/a.test.mjs`'),
    '0002-dyo.md': kalo('Δύο', '`scripts/__tests__/a.test.mjs`. Λείπει κάτι.'),
    '0003-tria.md': kalo('Τρία', 'Χωρίς έλεγχο ακόμη.', 'αντικαταστάθηκε από ADR-0001'),
  };
  a['README.md'] = readmeGia(['| [0001](0001-ena.md) | x | αποδεκτή |', '| [0002](0002-dyo.md) | x | αποδεκτή |',
    '| [0003](0003-tria.md) | x | αντικαταστάθηκε από ADR-0001 |'], ['0003-tria.md'], ['0002-dyo.md']);
  assert.deepEqual(elegxosAdr(a, yparxei), []);
});

test('συνθετικό: πιάνει τμήμα που λείπει, άκυρη κατάσταση, ανύπαρκτο τεστ, «Έλεγχο» χωρίς τίποτα, κενό αρίθμησης', () => {
  const a = {
    '0000-protypo.md': PROTYPO,
    '0001-ena.md': kalo('Ένα', '`scripts/__tests__/a.test.mjs`').replace('### Συνέπειες', '### Αποτελέσματα'),
    '0002-dyo.md': kalo('Δύο', '`scripts/__tests__/den_yparxei.test.mjs`', 'ίσως'),
    '0004-tessera.md': kalo('Τέσσερα', 'θα δούμε'),
    'Kako_Onoma.md': kalo('x', 'Χωρίς έλεγχο ακόμη'),
  };
  a['README.md'] = readmeGia(['| [0001](0001-ena.md) | x | αποδεκτή |', '| [0002](0002-dyo.md) | x | ίσως |', '| [0004](0004-tessera.md) | x | αποδεκτή |']);
  const l = elegxosAdr(a, yparxei).join('\n');
  assert.match(l, /0001-ena\.md: λείπει το τμήμα «### Συνέπειες»/);
  assert.match(l, /0002-dyo\.md: άκυρη κατάσταση «ίσως»/);
  assert.match(l, /0002-dyo\.md: ο έλεγχος δείχνει scripts\/__tests__\/den_yparxei\.test\.mjs/);
  assert.match(l, /0004-tessera\.md: ο «Έλεγχος» δεν δείχνει τεστ/);
  assert.match(l, /αρίθμηση: περίμενα 0003, βρήκα 0004/);
  assert.match(l, /Kako_Onoma\.md: όνομα όχι NNNN-titlos\.md/);
});

test('συνθετικό: πιάνει ελλιπές ευρετήριο, λάθος κατάσταση, λάθος λίστες, αντικατάσταση από ανύπαρκτο ADR', () => {
  const a = {
    '0000-protypo.md': PROTYPO,
    '0001-ena.md': kalo('Ένα', 'Χωρίς έλεγχο ακόμη'),
    '0002-dyo.md': kalo('Δύο', '`scripts/__tests__/a.test.mjs`', 'αντικαταστάθηκε από ADR-0009'),
    '0003-tria.md': kalo('Τρία', '`scripts/__tests__/a.test.mjs`'),
  };
  a['README.md'] = readmeGia(['| [0002](0002-dyo.md) | x | αποδεκτή |', '| [0003](0003-tria.md) | x | αποδεκτή |', '| [9](0009-leipei.md) | x | αποδεκτή |'],
    ['0003-tria.md']);
  const l = elegxosAdr(a, yparxei).join('\n');
  assert.match(l, /λείπει η γραμμή του 0001-ena\.md/);
  assert.match(l, /0002-dyo\.md κατάσταση «αποδεκτή», στο ADR «αντικαταστάθηκε από ADR-0009»/);
  assert.match(l, /0002-dyo\.md: αντικαταστάθηκε από ADR-0009 που δεν υπάρχει/);
  assert.match(l, /σύνδεσμος σε 0009-leipei\.md που δεν υπάρχει/);
  assert.match(l, /το 0001-ena\.md λείπει από τη λίστα «Χωρίς έλεγχο ακόμη»/);
  assert.match(l, /το 0003-tria\.md δεν ανήκει στη λίστα «Χωρίς έλεγχο ακόμη»/);
  assert.deepEqual(elegxosAdr({ '0000-protypo.md': PROTYPO }, yparxei), ['λείπει το README.md (ευρετήριο)']);
});

// ── ο αληθινός φάκελος ──
test('docs/adr: κάθε ADR έχει τα υποχρεωτικά τμήματα και δείχνει τον έλεγχό του· το ευρετήριο είναι πλήρες', () => {
  const onomata = readdirSync(FAKELOS);
  const ksena = onomata.filter(f => f !== 'README.md' && !ONOMA.test(f));
  assert.deepEqual(ksena, [], 'στο docs/adr μόνο README.md και NNNN-titlos.md');
  const arxeia = Object.fromEntries(onomata.map(f => [f, readFileSync(join(FAKELOS, f), 'utf8')]));
  assert.ok(Object.keys(arxeia).length >= 3, 'το docs/adr έχει πρότυπο, ευρετήριο και τουλάχιστον ένα ADR');
  assert.deepEqual(elegxosAdr(arxeia, p => existsSync(join(RIZA, p))), []);
});

test('το AGENTS.md στέλνει κάθε πράκτορα στο ευρετήριο των ADR και ζητά νέο ADR όταν αλλάζει απόφαση', () => {
  const kanones = readFileSync(join(RIZA, 'AGENTS.md'), 'utf8');
  assert.match(tmima(kanones, kanones.match(/^## Ροή εργασίας.*$/m)?.[0] ?? '') || '', /`docs\/adr\/README\.md`.*αλλαγή απόφασης = νέο ADR/);
  assert.match(readFileSync(join(RIZA, 'CLAUDE.md'), 'utf8'), /^@AGENTS\.md$/m, 'το CLAUDE.md φορτώνει το AGENTS.md');
});
