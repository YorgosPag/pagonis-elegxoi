// Ο εμπλουτισμός των GLB δεν ξανατρέχει για ίδια αρχεία, ίδιο IFC και ίδιες ρυθμίσεις.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { emploutiseMeMnimi } from '../mnimi_emploutismou.mjs';

test('ίδια αρχεία → από τη μνήμη· άλλο GLB, IFC, ρύθμιση ή κώδικας → ξανά· μισός εμπλουτισμός δεν κρατιέται', t => {
  const R = mkdtempSync(join(tmpdir(), 'mnimi-')), p = (...a) => join(R, ...a);
  t.after(() => rmSync(R, { recursive: true, force: true }));
  for (const f of ['m', 'src', 'tmp']) mkdirSync(p(f));
  const grapse = (a, x) => writeFileSync(p(a), x);
  grapse('m/montelo_3d_index.json', '{"orofoi":[{"id":"0"}]}'); grapse('m/montelo_3d_0.glb', 'glb'); grapse('x.ifc', 'ifc'); grapse('src/a.py', '1');
  // οι ρυθμίσεις θέλουν διαδρομή Windows· στο Linux του CI ισχύει και η «/»
  const rk = { ifc: p('x.ifc'), python: p('python'), pagonis_bim: p('src') };
  let fores = 0, plires = true;
  const ftiaxe = (fakelos, k, a, f) => {
    const d = join(f, `klasi${++fores}`); mkdirSync(d); writeFileSync(join(d, 'montelo_3d_0.glb'), `neo${fores}`);
    return plires ? { stadia: [{ onoma: 'glb-klasi', fakelos: d }, { onoma: 'arxiko', fakelos }], minymata: ['✓ έγινε'] } : { stadia: [{ onoma: 'arxiko', fakelos }], minymata: ['⚠'] };
  };
  const kane = (k = rk) => { const r = emploutiseMeMnimi(p('m'), k, null, p('tmp'), p('mnimi'), { ftiaxe }); return [fores, r.stadia.length > 1 && readFileSync(join(r.stadia[0].fakelos, 'montelo_3d_0.glb'), 'utf8'), r.stadia.at(-1).fakelos === p('m'), r.minymata[0]]; };
  assert.deepEqual(kane(), [1, 'neo1', true, '✓ έγινε']);
  rmSync(p('tmp/klasi1'), { recursive: true });
  assert.deepEqual(kane(), [1, 'neo1', true, '✓ έγινε · από τη μνήμη, ίδια αρχεία και ίδιο IFC']);
  let n = 1;
  for (const [a, x] of [['m/montelo_3d_0.glb', 'glb2'], ['x.ifc', 'ifc2'], ['src/a.py', '2'], ['m/montelo_3d_index.json', '{"orofoi":[{"id":"0"}],"x":1}']]) { grapse(a, x); assert.equal(kane()[0], ++n, a); assert.equal(kane()[0], n, a); }
  assert.equal(readdirSync(p('mnimi')).length, 2, 'κρατιούνται δύο');
  plires = false; grapse('x.ifc', 'ifc3');
  assert.deepEqual([kane()[0], kane()[0]], [n + 1, n + 2]);
});
