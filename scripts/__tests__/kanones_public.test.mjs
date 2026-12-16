// Ο κανόνας «μοντέλα ΠΟΤΕ στο Hosting» του ελέγχου PR είναι ο ΙΔΙΟΣ με του αυτόματου ανεβάσματος.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { MONTELO_RE, arxeiaMontelouStoPublic } from '../kanones_public.mjs';

test('ίδιος κανόνας με το MONTELO_RE του sygxronismos.mjs', () => {
  const s = readFileSync(new URL('../sygxronismos.mjs', import.meta.url), 'utf8');
  const m = /const MONTELO_RE = (\/.+\/[a-z]*);/.exec(s);
  assert.ok(m, 'το sygxronismos.mjs ορίζει MONTELO_RE');
  assert.equal(m[1], String(MONTELO_RE));
});

test('βρίσκει .glb / .gltf / .bin / montelo_* (και σε υποφακέλους, και κρυφά), όχι τα κανονικά αρχεία', () => {
  const f = mkdtempSync(join(tmpdir(), 'public-'));
  try {
    for (const a of ['index.html', 'fortotis.js', 'elegxoi3d_three-0.170.0.js', 'binary.js']) writeFileSync(join(f, a), 'x');
    assert.deepEqual(arxeiaMontelouStoPublic(f), []);
    mkdirSync(join(f, 'sub'));
    for (const a of ['a.GLB', 'b.gltf', 'c.bin', 'montelo_3d_index.json', 'sub/montelo_x.js', '.krymmeno.glb']) writeFileSync(join(f, a), 'x');
    assert.deepEqual(arxeiaMontelouStoPublic(f), ['.krymmeno.glb', 'a.GLB', 'b.gltf', 'c.bin', 'montelo_3d_index.json', 'sub/montelo_x.js']);
  } finally { rmSync(f, { recursive: true, force: true }); }
});
