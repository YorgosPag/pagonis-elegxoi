// Τοπική μνήμη του μοντέλου 3D (ADR-0042) με δοκιμαστική αποθήκη, χωρίς browser: έλεγχος sha256, διαγραφές, όριο μεγέθους, άρνηση χώρου.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import { ergasiesMnimis } from '../../public/paketa_mnimi.js';

const hash = b => createHash('sha256').update(b).digest('hex'), POLY = 1e9;
const kommati = (x, json) => { const b = Buffer.from(x); return { sha: hash(b), keimeno: JSON.stringify({ sha: hash(b), gz: gzipSync(b).toString('base64'), ...(json ? { json: 1 } : {}) }) }; };
function dokimastiki() {
  const m = new Map(), n = new Map();
  return { m, n, diavase: async k => m.get(k), grapse: async (k, x, b) => { m.set(k, structuredClone(x)); n.set(k, b); }, megethi: async () => new Map(n), svise: async l => l.forEach(k => { m.delete(k); n.delete(k); }) };
}

test('κλειστή από προεπιλογή', () => {
  assert.match(readFileSync(new URL('../../public/gz_vasis.js', import.meta.url), 'utf8'), /const TOPIKI_MNIMI = false;/, 'ανοίγει για όλους μόνο με απόφαση του Γιώργου (ADR-0042)');
});

test('κρατιέται και βρίσκεται με το sha256 του, κάθε έργο τα δικά του', async () => {
  const E = ergasiesMnimis(dokimastiki()), g = kommati([0, 1, 250, 255]), j = kommati('{"α":1}', true);
  assert.equal(await E.vres({ ergo: 'e', sha: g.sha }), null);
  assert.deepEqual([...(await E.kratise({ keimeno: g.keimeno, ergo: 'e', sha: g.sha, megisto: POLY })).u], [0, 1, 250, 255]);
  await E.kratise({ keimeno: j.keimeno, ergo: 'e', sha: j.sha, megisto: POLY });
  assert.deepEqual([...(await E.vres({ ergo: 'e', sha: g.sha })).u], [0, 1, 250, 255]);
  assert.equal((await E.vres({ ergo: 'e', sha: j.sha })).json, '{"α":1}');
  assert.equal(await E.vres({ ergo: 'allo', sha: g.sha }), null);
});

test('ούτε γράφει ούτε δίνει περιεχόμενο που δεν ταιριάζει με το sha256', async () => {
  const a = dokimastiki(), E = ergasiesMnimis(a), g = kommati([1, 2, 3]), psema = JSON.stringify({ ...JSON.parse(g.keimeno), gz: gzipSync(Buffer.from([9])).toString('base64') });
  await E.kratise({ keimeno: psema, ergo: 'e', sha: g.sha, megisto: POLY });
  assert.equal(a.m.size, 0);
  await a.grapse(`e/${g.sha}`, { u: new Uint8Array([9]) }, 1);
  assert.equal(await E.vres({ ergo: 'e', sha: g.sha }), null);
  assert.equal(a.m.size, 0, 'το χαλασμένο σβήστηκε');
});

test('διαγραφές: νέος χάρτης, χαμένη πρόσβαση, αποσύνδεση', async () => {
  const a = dokimastiki(), E = ergasiesMnimis(a), kleidia = () => [...a.m.keys()];
  for (const k of ['e/1', 'e/2', 'ee/1', 'f/1']) await a.grapse(k, { json: '' }, 1);
  assert.equal(await E.krata({ ergo: 'e', sha: ['2', '3'] }), 1); assert.deepEqual(kleidia(), ['e/2', 'ee/1', 'f/1']);
  await E.svise({ ergo: 'e' }); assert.deepEqual(kleidia(), ['ee/1', 'f/1'], 'μόνο το έργο χωρίς πρόσβαση');
  await E.svise({ ergo: null }); assert.deepEqual(kleidia(), []);
});

test('όριο μεγέθους: πρώτα φεύγουν τα άλλα έργα, και ό,τι δεν χωρά δεν κρατιέται, ακόμη κι αν έρθουν μαζί', async () => {
  const a = dokimastiki(), E = ergasiesMnimis(a), k = [1, 2, 3].map(n => kommati(Buffer.alloc(40, n)));
  await a.grapse('allo/x', { json: '' }, 50);
  const ola = await Promise.all(k.map(x => E.kratise({ keimeno: x.keimeno, ergo: 'e', sha: x.sha, megisto: 100 })));
  assert.deepEqual(ola.map(x => x.u.length), [40, 40, 40], 'η σελίδα τα παίρνει όλα');
  assert.deepEqual([...a.m.keys()], [`e/${k[0].sha}`, `e/${k[1].sha}`]);
});

test('ο browser αρνείται τον χώρο: το κομμάτι έρχεται κανονικά', async () => {
  const oxi = async () => { throw new Error('γεμάτος δίσκος'); }, E = ergasiesMnimis({ diavase: oxi, grapse: oxi, megethi: oxi, svise: oxi }), g = kommati([7]);
  assert.equal(await E.vres({ ergo: 'e', sha: g.sha }), null);
  assert.deepEqual([...(await E.kratise({ keimeno: g.keimeno, ergo: 'e', sha: g.sha, megisto: POLY })).u], [7]);
  assert.equal(await E.krata({ ergo: 'e', sha: [] }), null);
});
