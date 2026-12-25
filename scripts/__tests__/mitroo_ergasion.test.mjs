// ΜΗΤΡ-ΕΡΓ-01 / ΜΗΤΡ-ΕΡΓ-02: ψεύτικο gh, κανένα δίκτυο.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { ORIO_BODY, eisitiria, enimeroseMitroo, ftiaxeAnoixta, ftiaxeBody, katastasiPR, paliesAnalipseis, xorisAnathesi } from '../mitroo_ergasion.mjs';

const PR = [
  { repo: 'YorgosPag/pagonis-bim', number: 410, title: 'α | β', mergedAt: '2026-12-24T10:00:00Z', body: 'Closes #405\nfixes #405, resolves #7', labels: [{ name: 'lorida-a' }] },
  { repo: 'YorgosPag/pagonis-elegxoi', number: 685, title: 'ΔΙΣΚ-01', mergedAt: '2026-12-24T12:00:00Z', body: 'χωρίς εισιτήριο', labels: [{ name: 'lorida-b' }] },
  { repo: 'YorgosPag/pagonis-bim', number: 300, title: 'παλιό', mergedAt: '2026-11-30T09:00:00Z', body: '', labels: [] },
];

const PLITHI = { 'YorgosPag/pagonis-elegxoi': { ia: 113, ik: 239, pa: 2, pm: 332, pk: 15 }, 'YorgosPag/pagonis-bim': { ia: 23, ik: 111, pa: 1, pm: 273, pk: 4 } };
const ANOIXTA_EI = [
  { repo: 'YorgosPag/pagonis-elegxoi', number: 700, title: 'ΜΗΤΡ-ΕΡΓ-02', labels: [{ name: 'egkekrimeni-doulia' }, { name: 'lorida-b' }] },
  { repo: 'YorgosPag/pagonis-elegxoi', number: 701, title: 'νέο', labels: [{ name: 'anamoni-egkrisis' }] },
  { repo: 'YorgosPag/pagonis-bim', number: 406, title: 'Pset | ρολά', labels: [] },
];
const ANOIXTA_PR = [
  { repo: 'YorgosPag/pagonis-elegxoi', number: 699, title: 'ΣΥΝ-01', labels: [{ name: 'lorida-b' }, { name: 'elegxthike-claude' }], isDraft: false },
  { repo: 'YorgosPag/pagonis-elegxoi', number: 702, title: 'όριο 3', labels: [{ name: 'lorida-b' }], isDraft: false },
  { repo: 'YorgosPag/pagonis-bim', number: 420, title: 'ρολά', labels: [{ name: 'lorida-a' }], isDraft: true },
];
const anoixtaGia = () => ({ plithi: Object.fromEntries(Object.entries(PLITHI).map(([r, p]) => [r, { eisitiriaAnoixta: p.ia, eisitiriaKleista: p.ik, prAnoixta: p.pa, prMerged: p.pm, prKleista: p.pk }])),
  eisitiria: ANOIXTA_EI, prs: ANOIXTA_PR });
const toRepo = args => args[args.indexOf('-R') + 1];

function ftiaxeGh({ lista = [], sfalma = null, pr = PR, ei = ANOIXTA_EI, anoixtaPr = ANOIXTA_PR } = {}) {
  const klisis = [];
  const bodies = [];
  const megistoOrisma = { n: 0 };
  const trexe = async (cmd, args, opts = {}) => {
    klisis.push(args.join(' '));
    megistoOrisma.n = Math.max(megistoOrisma.n, ...args.map(a => a.length));
    assert.equal(opts.windowsHide, true, 'κάθε κλήση gh έχει windowsHide');
    const bf = args.indexOf('--body-file');
    if (bf >= 0) bodies.push(readFileSync(args[bf + 1], 'utf8'));
    if (sfalma && args[0] === sfalma) return { status: 1, stdout: '', stderr: 'boom' };
    if (args[0] === 'api') {
      const o = args.find(a => a.startsWith('o=')).slice(2), n = args.find(a => a.startsWith('n=')).slice(2), p = PLITHI[`${o}/${n}`];
      const t = x => ({ totalCount: x });
      return { status: 0, stdout: JSON.stringify({ data: { repository: { ia: t(p.ia), ik: t(p.ik), pa: t(p.pa), pm: t(p.pm), pk: t(p.pk) } } }), stderr: '' };
    }
    if (args[0] === 'pr' && args.includes('open')) return { status: 0, stdout: JSON.stringify(anoixtaPr.filter(p => p.repo === toRepo(args)).map(({ repo, ...r }) => r)), stderr: '' };
    if (args.includes('egkekrimeni-doulia')) return { status: 0, stdout: JSON.stringify(ei.filter(i => i.repo === toRepo(args) && i.labels.some(l => l.name === 'egkekrimeni-doulia')).map(i => ({ number: i.number, comments: i.sxolia ?? [] }))), stderr: '' };
    if (args[0] === 'issue' && args[1] === 'list' && !args.includes('--label')) return { status: 0, stdout: JSON.stringify(ei.filter(i => i.repo === toRepo(args)).map(({ repo, ...r }) => r)), stderr: '' };
    if (args[0] === 'pr') return { status: 0, stdout: JSON.stringify(pr.filter(p => args.includes(`YorgosPag/${p.repo.split('/').pop()}`) || args.includes(p.repo)).map(({ repo, ...r }) => r)), stderr: '' };
    if (args[0] === 'issue' && args[1] === 'list') return { status: 0, stdout: JSON.stringify(lista), stderr: '' };
    return { status: 0, stdout: 'https://github.com/x/y/issues/1\n', stderr: '' };
  };
  return { trexe, klisis, bodies, megistoOrisma };
}

describe('μητρώο εργασιών', () => {
  test('δύο repos → ένας πίνακας ανά μήνα, νεότερα πρώτα, με στήλη repo', () => {
    const b = ftiaxeBody(PR);
    assert.ok(b.indexOf('## 2026-12') < b.indexOf('## 2026-11'));
    assert.ok(b.indexOf('| elegxoi | `elegxoi#685`') < b.indexOf('| bim | `bim#410`'));
    assert.match(b, /Ολοκληρωμένα PR: 3\./);
    assert.match(b, /pulls\?q=is%3Apr%20is%3Amerged/);
  });
  test('Closes #n → στήλη εισιτηρίου· χωρίς εισιτήριο → «—»· το | στον τίτλο δεν σπά τον πίνακα', () => {
    assert.deepEqual(eisitiria('Closes #405\nfixes #405, resolves #7'), [7, 405]);
    const b = ftiaxeBody(PR);
    assert.match(b, /\| bim \| `bim#410` \| 2026-12-24 \| `bim#7`, `bim#405` \| A \| α \/ β \|/);
    assert.match(b, /\| elegxoi \| `elegxoi#685` \| 2026-12-24 \| — \| B \| ΔΙΣΚ-01 \|/);
  });
  test('idempotent: ίδια δεδομένα → ίδιο body, και δεύτερη εκτέλεση χωρίς edit', async () => {
    assert.equal(ftiaxeBody(PR), ftiaxeBody([...PR].reverse()));
    const g = ftiaxeGh({ lista: [{ number: 9, title: 'ΜΗΤΡΟΟ ΕΡΓΑΣΙΩΝ', body: ftiaxeBody(PR, { anoixta: anoixtaGia() }) }] });
    assert.deepEqual(await enimeroseMitroo({ trexe: g.trexe }), { ok: true, allage: 'kamia', number: 9 });
    assert.ok(!g.klisis.some(k => k.startsWith('issue edit')));
  });
  test('αλλαγμένο body → issue edit· λείπει το εισιτήριο → δημιουργία', async () => {
    const a = ftiaxeGh({ lista: [{ number: 9, title: 'ΜΗΤΡΟΟ ΕΡΓΑΣΙΩΝ', body: 'παλιό' }] });
    assert.equal((await enimeroseMitroo({ trexe: a.trexe })).allage, 'enimerosi');
    assert.ok(a.klisis.some(k => k.startsWith('issue edit 9')));
    const b = ftiaxeGh({ lista: [] });
    assert.equal((await enimeroseMitroo({ trexe: b.trexe })).allage, 'dimiourgia');
  });
  test('σφάλμα του gh → δεν πετά, γράφει στο log', async () => {
    const log = [];
    const g = ftiaxeGh({ sfalma: 'pr' });
    const r = await enimeroseMitroo({ trexe: g.trexe, log: m => log.push(m) });
    assert.equal(r.ok, false);
    assert.match(log[0], /μητρώο εργασιών: gh pr list/);
  });

  test('κανένας σκέτος αριθμός #n, κανένα @ ή <! από τίτλους', () => {
    const b = ftiaxeBody([{ repo: 'YorgosPag/pagonis-bim', number: 5, title: 'Fix #12 @someone <!-- κρυφό', mergedAt: '2026-12-01T00:00:00Z', body: 'Closes #3', labels: [] }]);
    assert.ok(!/(^|[^a-z`])#\d/.test(b.replace(/`[a-z]+#\d+`/g, '')), 'σκέτο #n');
    assert.ok(!b.includes('@someone') && !b.includes('<!-- κρυφό'));
    assert.ok(b.includes('&lt;!-- κρυφό'));
  });
  test('όριο μεγέθους: κόβει στα παλαιότερα και το πλήθος λέει «τελευταία N από M»', () => {
    const πολλά = Array.from({ length: 800 }, (_, i) => ({ repo: 'YorgosPag/pagonis-bim', number: i + 1, title: 'τίτλος '.repeat(8),
      mergedAt: new Date(Date.parse('2026-01-01') + i * 3_600_000).toISOString(), body: '', labels: [] }));
    const b = ftiaxeBody(πολλά);
    assert.ok(b.length <= ORIO_BODY, `μέγεθος ${b.length}`);
    assert.match(b, /τελευταία \d+ από 800/);
    assert.ok(b.includes('`bim#800`') && !b.includes('`bim#1`'));
  });
  test('το body γράφεται με --body-file (κανένα μεγάλο όρισμα) και το προσωρινό αρχείο σβήνεται', async () => {
    const πολλά = Array.from({ length: 600 }, (_, i) => ({ repo: 'YorgosPag/pagonis-bim', number: i + 1, title: 'τίτλος '.repeat(8),
      mergedAt: new Date(Date.parse('2026-01-01') + i * 3_600_000).toISOString(), body: '', labels: [] }));
    const g = ftiaxeGh({ lista: [{ number: 9, title: 'ΜΗΤΡΟΟ ΕΡΓΑΣΙΩΝ', body: 'παλιό' }], pr: πολλά });
    assert.equal((await enimeroseMitroo({ trexe: g.trexe })).allage, 'enimerosi');
    assert.ok(g.klisis.some(k => k.includes('--body-file')) && !g.klisis.some(k => k.includes('--body ')));
    assert.ok(g.megistoOrisma.n < 8000, `μέγιστο όρισμα ${g.megistoOrisma.n}`);
    assert.ok(g.bodies[0].length > 8000);
  });

  // ΜΗΤΡ-ΕΡΓ-02
  test('σύνοψη στην αρχή: πλήθη ανοιχτών / κλειστών εισιτηρίων και PR ανά repo, πριν από τα ολοκληρωμένα', () => {
    const b = ftiaxeBody(PR, { anoixta: anoixtaGia() });
    assert.match(b, /\| elegxoi \| 113 \| 1 \| 1 \| 239 \| 2 \| 332 \| 15 \|/);
    assert.match(b, /\| bim \| 23 \| 0 \| 0 \| 111 \| 1 \| 273 \| 4 \|/);
    assert.ok(b.indexOf('## Σύνοψη') < b.indexOf('## Ανοιχτά PR') && b.indexOf('## Ανοιχτά PR') < b.indexOf('## Ανοιχτά εισιτήρια'));
    assert.ok(b.indexOf('## Ανοιχτά εισιτήρια') < b.indexOf('## Ολοκληρωμένα') && b.indexOf('## Ολοκληρωμένα') < b.indexOf('### 2026-12'));
    assert.match(b, /Ανοιχτά PR ανά λωρίδα: elegxoi: B 2 — bim: A 1\./);
  });
  // ADR-0016
  const EGK = { name: 'egkekrimeni-doulia' }, ELEGXOI = 'YorgosPag/pagonis-elegxoi', BIM = 'YorgosPag/pagonis-bim';
  const eis = (number, extra = {}) => ({ repo: ELEGXOI, number, title: `τ${number}`, labels: [EGK], ...extra });
  const sx = (body, authorAssociation = 'OWNER') => [{ body, authorAssociation, createdAt: new Date(Date.now() - 2 * 3_600_000).toISOString() }];
  test('χωρίς ανάθεση: μόνο εγκεκριμένα που δεν τα έχει κανείς, και όσα δεν έχουν λωρίδα', () => {
    const n = xorisAnathesi({
      eisitiria: [eis(1), eis(2, { labels: [EGK, { name: 'lorida-b' }] }), eis(3, { labels: [{ name: 'lorida-b' }] }),
        eis(4, { assignees: [{ login: 'melos' }] }), eis(5, { comments: sx('Πήρα το #5') }), eis(6), eis(60),
        eis(7, { comments: sx('Πήρα το #7', 'NONE') }), eis(6, { repo: BIM }), eis(8, { comments: [...sx('Πήρα το #8'), { ...sx('Αφήνω το #8')[0], createdAt: new Date().toISOString() }] })],
      prs: [{ repo: ELEGXOI, number: 90, title: 'x', body: 'Refs #6', labels: [], isDraft: true }],
    }).map(i => `${i.repo === BIM ? 'bim' : 'elegxoi'}#${i.number}`);
    assert.deepEqual(n, ['elegxoi#1', 'elegxoi#2', 'elegxoi#60', 'elegxoi#7', 'elegxoi#8', 'bim#6']);
  });
  test('παλιά ανάληψη: 23 ώρες όχι, 25 ώρες χωρίς PR ναι, 25 ώρες με ανοιχτό PR όχι· ποτέ μαζί με τα ελεύθερα', () => {
    const TORA = Date.parse('2026-12-26T12:00:00Z');
    const prin = (n, ores) => ({ comments: [{ ...sx(`Πήρα το #${n}`)[0], createdAt: new Date(TORA - ores * 3_600_000).toISOString() }] });
    const dedomena = {
      eisitiria: [eis(1, prin(1, 23)), eis(2, prin(2, 25)), eis(3, prin(3, 25)), eis(4), eis(5, { ...prin(5, 25), assignees: [{ login: 'melos' }] })],
      prs: [{ repo: ELEGXOI, number: 90, title: 'x', body: 'Refs #3', labels: [], isDraft: true }],
    };
    assert.deepEqual(paliesAnalipseis(dedomena, TORA).map(i => i.number), [2]);
    assert.deepEqual(xorisAnathesi(dedomena, TORA).map(i => i.number), [4]);
  });
  test('παλιά ανάληψη: δική της ενότητα με σημείωση, μετά τα ελεύθερα και πριν από τα ανοιχτά PR', async () => {
    const g = ftiaxeGh({ ei: [eis(700, { sxolia: [{ ...sx('Πήρα το #700')[0], createdAt: '2020-01-01T00:00:00Z' }] })] });
    await enimeroseMitroo({ trexe: g.trexe });
    const b = g.bodies[0];
    assert.match(b, /## Εγκεκριμένα με παλιά ανάληψη \(1\)\n\n.*\n.*\n\| elegxoi \| `elegxoi#700` \| — \| παλιά ανάληψη \| τ700 \|/);
    assert.match(b, /## Εγκεκριμένα χωρίς ανάθεση \(0\)/);
    const [a, p, o] = ['## Εγκεκριμένα χωρίς', '## Εγκεκριμένα με παλιά', '## Ανοιχτά PR'].map(x => b.indexOf(x));
    assert.ok(a < p && p < o);
  });
  test('χωρίς ανάθεση: το bot διαβάζει τα σχόλια, η λίστα μπαίνει πριν από τα ανοιχτά PR', async () => {
    const gia = async sxolia => {
      const g = ftiaxeGh({ ei: [eis(700, { sxolia })] });
      await enimeroseMitroo({ trexe: g.trexe });
      return g.bodies[0];
    };
    const b = await gia([]);
    assert.match(b, /## Εγκεκριμένα χωρίς ανάθεση \(1\)\n\n.*\n.*\n\| elegxoi \| `elegxoi#700` \| — \| τ700 \|/);
    assert.ok(b.indexOf('## Εγκεκριμένα χωρίς ανάθεση') < b.indexOf('## Ανοιχτά PR'));
    assert.match(await gia(sx('Πήρα το #700')), /## Εγκεκριμένα χωρίς ανάθεση \(0\)\n\nΚανένα\./);
  });
  test('λίστα ανοιχτών PR με λωρίδα και κατάσταση· εισιτήρια με εγκεκριμένο / αναμονή έγκρισης', () => {
    const b = ftiaxeBody(PR, { anoixta: anoixtaGia() });
    assert.match(b, /\| elegxoi \| `elegxoi#699` \| B \| ΔΕΚΤΟ · περιμένει «Εγκρίνω» \| ΣΥΝ-01 \|/);
    assert.match(b, /\| elegxoi \| `elegxoi#702` \| B \| περιμένει έλεγχο \| όριο 3 \|/);
    assert.match(b, /\| bim \| `bim#420` \| A \| πρόχειρο \| ρολά \|/);
    assert.match(b, /\| elegxoi \| `elegxoi#700` \| εγκεκριμένο \| B \| ΜΗΤΡ-ΕΡΓ-02 \|/);
    assert.match(b, /\| elegxoi \| `elegxoi#701` \| αναμονή έγκρισης \| — \| νέο \|/);
    assert.match(b, /\| bim \| `bim#406` \| — \| — \| Pset \/ ρολά \|/);   // ασφάλεια τίτλου
    assert.ok(b.indexOf('`elegxoi#702`') < b.indexOf('`elegxoi#699`'), 'νεότερα πρώτα');
    assert.equal(katastasiPR([{ name: 'egkrithike' }, { name: 'elegxthike-claude' }]), 'εγκρίθηκε, προς merge');
  });
  test('μηδέν ανοιχτά: η σύνοψη υπάρχει πάντα, οι λίστες λένε «Κανένα.»', () => {
    const b = ftiaxeBody([], { anoixta: { plithi: {}, eisitiria: [], prs: [] } });
    assert.match(b, /\| elegxoi \| \? \| 0 \| 0 \| \? \|/);
    assert.match(b, /## Ανοιχτά PR \(0\)\n\nΚανένα\./);
    assert.match(b, /## Ανοιχτά εισιτήρια \(0\)\n\nΚανένα\./);
    assert.match(b, /Ανοιχτά PR ανά λωρίδα: elegxoi: κανένα — bim: κανένα\./);
  });
  test('πολλά ανοιχτά: οι λίστες κόβονται στο μισό όριο με «πρώτα N από M», το σύνολο μένει στο όριο', () => {
    const ei = Array.from({ length: 2000 }, (_, i) => ({ repo: 'YorgosPag/pagonis-elegxoi', number: i + 1, title: 'τίτλος '.repeat(8), labels: [] }));
    const b = ftiaxeBody(PR, { anoixta: { ...anoixtaGia(), eisitiria: ei } });
    assert.ok(b.length <= ORIO_BODY, `μέγεθος ${b.length}`);
    assert.match(b, /## Ανοιχτά εισιτήρια \(πρώτα \d+ από 2000\)/);
    assert.ok(b.includes('`elegxoi#2000`') && !b.includes('`elegxoi#1` '));
    assert.match(b, /Ολοκληρωμένα PR: 3\./);
    assert.ok(ftiaxeAnoixta({ eisitiria: ei }).join('\n').length <= ORIO_BODY / 2);
  });
  test('ασφάλεια τίτλων ανοιχτών: κανένα σκέτο #n, @ ή <!', () => {
    const b = ftiaxeBody([], { anoixta: { plithi: {}, prs: [{ repo: 'YorgosPag/pagonis-bim', number: 5, title: 'Fix #12 @someone <!-- κρυφό', labels: [] }],
      eisitiria: [{ repo: 'YorgosPag/pagonis-bim', number: 6, title: 'βλ. #9 @x', labels: [] }] } });
    assert.ok(!/(^|[^a-z`])#\d/.test(b.replace(/`[a-z]+#\d+`/g, '')), 'σκέτο #n');
    assert.ok(!b.includes('@someone') && !b.includes('@x') && !b.includes('<!-- κρυφό'));
  });
  test('enimeroseMitroo: διαβάζει πλήθη (GraphQL) και ανοιχτά, idempotent με ίδια δεδομένα', async () => {
    const g = ftiaxeGh({ lista: [{ number: 9, title: 'ΜΗΤΡΟΟ ΕΡΓΑΣΙΩΝ', body: 'παλιό' }] });
    assert.equal((await enimeroseMitroo({ trexe: g.trexe })).allage, 'enimerosi');
    assert.ok(g.klisis.some(k => k.startsWith('api graphql')));
    assert.ok(g.klisis.some(k => k.startsWith('pr list -R YorgosPag/pagonis-bim --state open')));
    assert.match(g.bodies[0], /\| elegxoi \| 113 \|/);
    const g2 = ftiaxeGh({ lista: [{ number: 9, title: 'ΜΗΤΡΟΟ ΕΡΓΑΣΙΩΝ', body: g.bodies[0] }] });
    assert.equal((await enimeroseMitroo({ trexe: g2.trexe })).allage, 'kamia');
  });
  test('εισιτήριο βρίσκεται με ετικέτα ΚΑΙ τίτλο· με άλλον τίτλο δημιουργείται νέο', async () => {
    const g = ftiaxeGh({ lista: [{ number: 3, title: 'κάτι άλλο', body: '' }] });
    assert.equal((await enimeroseMitroo({ trexe: g.trexe })).allage, 'dimiourgia');
  });
  test('δεδομένο έργου στον τίτλο PR: όσα γράφει ο συγγραφέας του PR περνούν ως έχουν (το μητρώο δεν φιλτράρει ονόματα)', () => {
    const b = ftiaxeBody([{ repo: 'YorgosPag/pagonis-bim', number: 5, title: 'ΕΡΓΟ-Χ τίτλος', mergedAt: '2026-12-01T00:00:00Z', body: 'ΕΡΓΟ-Χ μέσα στο σώμα', labels: [] }]);
    assert.ok(b.includes('ΕΡΓΟ-Χ τίτλος'));
    assert.ok(!b.includes('ΕΡΓΟ-Χ μέσα στο σώμα'), 'το σώμα του PR δεν μπαίνει ποτέ, μόνο οι αριθμοί των εισιτηρίων');
  });
});
