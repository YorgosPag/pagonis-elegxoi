// ΜΗΤΡ-ΕΡΓ-01 (#688): ψεύτικο gh, κανένα δίκτυο.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { ORIO_BODY, eisitiria, enimeroseMitroo, ftiaxeBody } from '../mitroo_ergasion.mjs';

const PR = [
  { repo: 'YorgosPag/pagonis-bim', number: 410, title: 'α | β', mergedAt: '2026-12-24T10:00:00Z', body: 'Closes #405\nfixes #405, resolves #7', labels: [{ name: 'lorida-a' }] },
  { repo: 'YorgosPag/pagonis-elegxoi', number: 685, title: 'ΔΙΣΚ-01', mergedAt: '2026-12-24T12:00:00Z', body: 'χωρίς εισιτήριο', labels: [{ name: 'lorida-b' }] },
  { repo: 'YorgosPag/pagonis-bim', number: 300, title: 'παλιό', mergedAt: '2026-11-30T09:00:00Z', body: '', labels: [] },
];

function ftiaxeGh({ lista = [], sfalma = null, pr = PR } = {}) {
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
    const g = ftiaxeGh({ lista: [{ number: 9, title: 'ΜΗΤΡΟΟ ΕΡΓΑΣΙΩΝ', body: ftiaxeBody(PR) }] });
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
  test('εισιτήριο βρίσκεται με ετικέτα ΚΑΙ τίτλο· με άλλον τίτλο δημιουργείται νέο', async () => {
    const g = ftiaxeGh({ lista: [{ number: 3, title: 'κάτι άλλο', body: '' }] });
    assert.equal((await enimeroseMitroo({ trexe: g.trexe })).allage, 'dimiourgia');
  });
  test('δεδομένο έργου στον τίτλο PR: όσα γράφει ο συγγραφέας του PR περνούν ως έχουν (το μητρώο δεν φιλτράρει ονόματα)', () => {
    const b = ftiaxeBody([{ repo: 'YorgosPag/pagonis-bim', number: 5, title: 'KOLEVO τίτλος', mergedAt: '2026-12-01T00:00:00Z', body: 'KOLEVO μέσα στο σώμα', labels: [] }]);
    assert.ok(b.includes('KOLEVO τίτλος'));
    assert.ok(!b.includes('KOLEVO μέσα στο σώμα'), 'το σώμα του PR δεν μπαίνει ποτέ, μόνο οι αριθμοί των εισιτηρίων');
  });
});
