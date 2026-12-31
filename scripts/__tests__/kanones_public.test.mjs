// Ο κανόνας «μοντέλα ΠΟΤΕ στο Hosting» του ελέγχου PR είναι ο ΙΔΙΟΣ με του αυτόματου ανεβάσματος.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { AGNOEITAI, MONTELO_RE, anevainei, arxeiaMontelouStoPublic, globSeRegExp } from '../kanones_public.mjs';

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
    for (const a of ['a.GLB', 'b.gltf', 'c.bin', 'montelo_3d_index.json', 'sub/montelo_x.js', '.krymmeno.glb', 'fotismos.json', 'sub/aerismos.json', 'fotismos.js', 'ylika_index.json', 'xromata_opseon.json', 'xromata_opseon.js', 'ylika.js']) writeFileSync(join(f, a), 'x');
    assert.deepEqual(arxeiaMontelouStoPublic(f), ['.krymmeno.glb', 'a.GLB', 'b.gltf', 'c.bin', 'fotismos.json', 'montelo_3d_index.json', 'sub/aerismos.json', 'sub/montelo_x.js', 'xromata_opseon.json', 'ylika_index.json']);
  } finally { rmSync(f, { recursive: true, force: true }); }
});

test('Φ1β-4 ΔΕΝ ανεβαίνουν: η σελίδα-δοκιμή v3/dokimi.*, τα κρυφά, το firebase.json — ανεβαίνουν: τα modules του v3 και η σελίδα', () => {
  const fb = JSON.parse(readFileSync(new URL('../../firebase.json', import.meta.url), 'utf8'));
  assert.ok(fb.hosting.ignore.includes('v3/dokimi.*'), 'firebase.json: hosting.ignore → v3/dokimi.*');
  assert.equal(AGNOEITAI.length, fb.hosting.ignore.length, 'ΜΙΑ πηγή: όλα τα μοτίβα από το firebase.json');
  for (const a of ['v3/dokimi.html', 'v3/dokimi.js', 'firebase.json', '.git', 'v3/.krymmeno', 'v3/vendor/.x/y.js', '.elegxoi3d_three-0.170.0.js.tmp']) assert.equal(anevainei(a), false, a);
  for (const a of ['index.html', 'meleti.html', 'v3', 'v3/pyrinas.js', 'v3/index.js', 'v3/package.json', 'v3/vendor/three/build/three.module.min.js', 'v3/dokimi', 'v3/sub/dokimi.html', 'x/firebase.json']) assert.equal(anevainei(a), true, a);
  assert.ok(globSeRegExp('**/.*').test('.git') && globSeRegExp('**/.*').test('a/b/.c') && !globSeRegExp('**/.*').test('a/b.c'));
  assert.ok(globSeRegExp('a?.js').test('ab.js') && !globSeRegExp('a?.js').test('a/.js'));
});

test('Φ1β-4 sygxronismos.mjs: η λίστα αρχείων του ανεβάσματος περνά από το anevainei (καμία δεύτερη λίστα εξαιρέσεων)', () => {
  const s = readFileSync(new URL('../sygxronismos.mjs', import.meta.url), 'utf8');
  assert.match(s, /import \{ anevainei \} from '\.\/kanones_public\.mjs';/);
  assert.match(s, /if \(!olaTa && !anevainei\(s\)\) continue;/);
  assert.doesNotMatch(s, /s !== 'firebase\.json'|e\.name\.startsWith\('\.'\)/, 'παλιοί χειρόγραφοι κανόνες');
});
