// ΜΗΤΡ-ΕΡΓ-01 (#688): ψεύτικο gh, κανένα δίκτυο.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { eisitiria, enimeroseMitroo, ftiaxeBody } from '../mitroo_ergasion.mjs';

const PR = [
  { repo: 'YorgosPag/pagonis-bim', number: 410, title: 'α | β', mergedAt: '2026-12-24T10:00:00Z', body: 'Closes #405\nfixes #405, resolves #7', labels: [{ name: 'lorida-a' }] },
  { repo: 'YorgosPag/pagonis-elegxoi', number: 685, title: 'ΔΙΣΚ-01', mergedAt: '2026-12-24T12:00:00Z', body: 'χωρίς εισιτήριο', labels: [{ name: 'lorida-b' }] },
  { repo: 'YorgosPag/pagonis-bim', number: 300, title: 'παλιό', mergedAt: '2026-11-30T09:00:00Z', body: '', labels: [] },
];

function ftiaxeGh({ lista = [], sfalma = null, pr = PR } = {}) {
  const klisis = [];
  const trexe = async (cmd, args) => {
    klisis.push(args.join(' '));
    if (sfalma && args[0] === sfalma) return { status: 1, stdout: '', stderr: 'boom' };
    if (args[0] === 'pr') return { status: 0, stdout: JSON.stringify(pr.filter(p => args.includes(`YorgosPag/${p.repo.split('/').pop()}`) || args.includes(p.repo)).map(({ repo, ...r }) => r)), stderr: '' };
    if (args[0] === 'issue' && args[1] === 'list') return { status: 0, stdout: JSON.stringify(lista), stderr: '' };
    return { status: 0, stdout: 'https://github.com/x/y/issues/1\n', stderr: '' };
  };
  return { trexe, klisis };
}

describe('μητρώο εργασιών', () => {
  test('δύο repos → ένας πίνακας ανά μήνα, νεότερα πρώτα, με στήλη repo', () => {
    const b = ftiaxeBody(PR);
    assert.ok(b.indexOf('## 2026-12') < b.indexOf('## 2026-11'));
    assert.ok(b.indexOf('| pagonis-elegxoi | #685') < b.indexOf('| pagonis-bim | #410'));
    assert.match(b, /Ολοκληρωμένα PR: 3\./);
  });
  test('Closes #n → στήλη εισιτηρίου· χωρίς εισιτήριο → «—»· το | στον τίτλο δεν σπά τον πίνακα', () => {
    assert.deepEqual(eisitiria('Closes #405\nfixes #405, resolves #7'), [7, 405]);
    const b = ftiaxeBody(PR);
    assert.match(b, /\| pagonis-bim \| #410 \| 2026-12-24 \| #7, #405 \| A \| α \/ β \|/);
    assert.match(b, /\| pagonis-elegxoi \| #685 \| 2026-12-24 \| — \| B \| ΔΙΣΚ-01 \|/);
  });
  test('idempotent: ίδια δεδομένα → ίδιο body, και δεύτερη εκτέλεση χωρίς edit', async () => {
    assert.equal(ftiaxeBody(PR), ftiaxeBody([...PR].reverse()));
    const g = ftiaxeGh({ lista: [{ number: 9, body: ftiaxeBody(PR) }] });
    assert.deepEqual(await enimeroseMitroo({ trexe: g.trexe }), { ok: true, allage: 'kamia', number: 9 });
    assert.ok(!g.klisis.some(k => k.startsWith('issue edit')));
  });
  test('αλλαγμένο body → issue edit· λείπει το εισιτήριο → δημιουργία', async () => {
    const a = ftiaxeGh({ lista: [{ number: 9, body: 'παλιό' }] });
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
  test('κανένα δεδομένο έργου: μόνο αριθμοί και τίτλοι', () => {
    assert.ok(!/KOLEVO|ΚΟΛΟΚΥΘ/i.test(ftiaxeBody(PR)));
  });
});
