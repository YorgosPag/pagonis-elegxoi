import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const FAK = join(import.meta.dirname, '..', '..', '.claude', 'agents');
const ARXEIA = readdirSync(FAK).filter((f) => f.endsWith('.md'));
const KEFALI = (f) => {
  const m = readFileSync(join(FAK, f), 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  assert.ok(m, `${f}: λείπει το frontmatter`);
  const k = Object.fromEntries(m[1].split('\n').map((g) => [g.slice(0, g.indexOf(':')).trim(), g.slice(g.indexOf(':') + 1).trim()]));
  return { k, soma: m[2] };
};
const GRAFEI = ['Edit', 'Write', 'NotebookEdit', 'Agent'];

test('υπάρχουν οι τρεις βοηθοί του ΡΟΗ-05', () => {
  assert.deepEqual(ARXEIA.sort(), ['anazitisi.md', 'elegxos-test.md', 'katastasi-pr.md']);
});

for (const f of ARXEIA) {
  test(`${f}: Haiku, όνομα = αρχείο, μόνο εργαλεία ανάγνωσης, σύντομη απάντηση`, () => {
    const { k, soma } = KEFALI(f);
    assert.equal(k.name, f.replace(/\.md$/, ''));
    assert.ok(k.description?.length > 20);
    assert.equal(k.model, 'haiku');
    assert.ok(k.tools, 'λείπει το tools: (αλλιώς κληρονομεί όλα τα εργαλεία)');
    const e = k.tools.split(',').map((s) => s.trim());
    for (const g of GRAFEI) assert.ok(!e.includes(g), `${f}: δεν πρέπει να έχει ${g}`);
    assert.equal(k.permissionMode, undefined, 'καμία αλλαγή στις άδειες');
    assert.match(soma, /έως 15 γραμμές/);
    assert.match(soma, /ΡΟΗ-05/);
  });
}
